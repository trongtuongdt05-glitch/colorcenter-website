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
  const lines: string[] = [];
  for (const paragraph of root.getElementsByTagNameNS(wordNs,'p')) {
    const text = Array.from(paragraph.getElementsByTagNameNS(wordNs,'t')).map(node=>node.textContent).join('').trim();
    if (!text) continue;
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
  return result;
}
