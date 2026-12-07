import JSZip from 'jszip';

const wordNs = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const fields = new Map([
  ['tiêu đề','title'], ['từ khóa chính','keyword'], ['mô tả seo','description'],
] as const);

export async function importWord(file: File) {
  if (!/\.docx$/i.test(file.name) || file.size > 5 * 1024 * 1024) {
    throw new Error('Chọn tệp Word .docx tối đa 5 MB.');
  }
  const zip = await JSZip.loadAsync(file);
  const document = await zip.file('word/document.xml')?.async('string');
  if (!document || document.length > 4_000_000) throw new Error('Không đọc được nội dung Word.');
  const xml = new DOMParser().parseFromString(document,'application/xml');
  const root = xml.getElementsByTagNameNS(wordNs,'body')[0];
  if (!root || xml.querySelector('parsererror')) throw new Error('Nội dung Word không hợp lệ.');
  const result: {title?:string;keyword?:string;description?:string;body:string} = {body:''};
  const photos: {file:File;alt:string}[] = [];
  const relationshipNs = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const relationText = await zip.file('word/_rels/document.xml.rels')?.async('string');
  const relations = new Map<string,string>();
  if (relationText) {
    const rels = new DOMParser().parseFromString(relationText,'application/xml');
    for (const rel of Array.from(rels.getElementsByTagNameNS('*','Relationship'))) {
      const target = rel.getAttribute('Target') ?? '';
      const id = rel.getAttribute('Id');
      if (id && /^media\/[\w.-]+\.(?:jpe?g|png|webp)$/i.test(target) && rel.getAttribute('TargetMode') !== 'External') relations.set(id,target);
    }
  }
  const lines: string[] = [];
  for (const paragraph of root.getElementsByTagNameNS(wordNs,'p')) {
    const text = Array.from(paragraph.getElementsByTagNameNS(wordNs,'t')).map(node=>node.textContent).join('').trim();
    for (const drawing of Array.from(paragraph.getElementsByTagNameNS(wordNs,'drawing'))) {
      const blip = drawing.getElementsByTagNameNS('http://schemas.openxmlformats.org/drawingml/2006/main','blip')[0];
      const target = relations.get(blip?.getAttributeNS(relationshipNs,'embed') ?? '');
      const entry = target && zip.file(`word/${target}`);
      if (!entry) throw new Error('Word có ảnh không hỗ trợ. Hãy dùng ảnh JPG, PNG hoặc WebP chèn trực tiếp.');
      if (photos.length === 10) throw new Error('Mỗi bài hỗ trợ tối đa 10 ảnh.');
      const bytes = await entry.async('arraybuffer');
      if (bytes.byteLength > 4 * 1024 * 1024) throw new Error('Mỗi ảnh trong Word cần nhỏ hơn hoặc bằng 4 MB.');
      const extension = target.split('.').pop()?.toLowerCase();
      const type = extension === 'jpg' || extension === 'jpeg' ? 'image/jpeg' : `image/${extension}`;
      const alt = drawing.getElementsByTagNameNS('*','docPr')[0]?.getAttribute('descr') ?? '';
      photos.push({file:new File([bytes],target.slice(6),{type}),alt:alt.slice(0,180)});
      if (photos.length > 1) lines.push(`[ẢNH ${photos.length}]`);
    }
    if (!text || (photos.length && /^\[ẢNH \d+\]$/iu.test(text))) continue;
    const style = paragraph.getElementsByTagNameNS(wordNs,'pStyle')[0]?.getAttributeNS(wordNs,'val');
    if (!lines.length) {
      const header = text.match(/^(Tiêu đề|Từ khóa chính|Mô tả SEO)\s*:\s*(.*)$/iu);
      if (header) {
        const field = fields.get(header[1].toLowerCase() as 'tiêu đề'|'từ khóa chính'|'mô tả seo');
        if (field) result[field] = header[2];
        continue;
      }
      if (/^Nội dung(?: bài viết)?\s*:?$/iu.test(text)) continue;
      if (!result.title && (style === 'Title' || style === 'Heading1')) {
        result.title = text;
        continue;
      }
    }
    const heading = paragraph.getElementsByTagNameNS(wordNs,'outlineLvl')[0]?.getAttributeNS(wordNs,'val');
    const prefix = /^#{2,3} /.test(text) ? '' :
      style === 'Heading3' || heading === '2' ? '### ' :
      /^Heading[12]$/.test(style ?? '') || heading === '0' || heading === '1' ? '## ' : '';
    lines.push(prefix + text);
  }
  result.body = lines.join('\n\n');
  if (!result.body || result.body.length > 50000) throw new Error('Bài cần có nội dung và tối đa 50.000 ký tự.');
  if ((result.title?.length ?? 0) > 120 || (result.keyword?.length ?? 0) > 100 || (result.description?.length ?? 0) > 250) {
    throw new Error('Tiêu đề, từ khóa hoặc mô tả SEO trong Word vượt độ dài cho phép.');
  }
  return {...result,photos};
}
