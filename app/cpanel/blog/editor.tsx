'use client';

import { useActionState, useState } from 'react';
import type { BlogPost } from '../../../lib/blog';
import { slugify } from '../../../lib/site-navigation';
import { saveBlogPost } from './actions';

const topics = [
  ['Color C','Color C thi công biển hiệu như thế nào?','Khảo sát mặt bằng','Chọn vật liệu','Gia công và lắp đặt'],
  ['Biển quảng cáo','Các loại biển quảng cáo cho mặt tiền cửa hàng','Chữ nổi và hộp đèn','Vật liệu theo vị trí lắp','Chi phí cần dự trù'],
  ['Thi công biển hiệu','Quy trình thi công biển hiệu từ khảo sát đến bàn giao','Đo đạc mặt tiền','Duyệt thiết kế','Lắp đặt và nghiệm thu'],
  ['Biển hiệu Sài Gòn','Kinh nghiệm làm biển hiệu Sài Gòn cho cửa hàng mới','Nhận diện từ ngoài đường','Ánh sáng buổi tối','Chuẩn bị ảnh và kích thước'],
  ['Biển hiệu HCM','Chi phí làm biển hiệu HCM phụ thuộc vào những gì?','Diện tích và vật liệu','Chữ nổi và đèn LED','Vị trí và điều kiện thi công'],
  ['Bảng hiệu mica chữ nổi','Khi nào nên dùng bảng hiệu mica chữ nổi?','Đặc điểm của mica','Các kiểu đi đèn','Bảo dưỡng định kỳ'],
  ['Bảng hiệu hộp đèn','Cách chọn bảng hiệu hộp đèn cho mặt tiền nhỏ','Độ sáng','Kích thước mặt biển','Vị trí lắp đặt'],
  ['Biển hiệu inox','Biển hiệu inox phù hợp với những mặt tiền nào?','Bề mặt inox','Vị trí sử dụng','Tùy chọn chiếu sáng'],
];

const normalize = (value: string) => value.trim().toLocaleLowerCase('vi').normalize('NFC');

export function BlogEditor({post}: {post?:BlogPost}) {
  const [error, action, pending] = useActionState(saveBlogPost,'');
  const [title,setTitle] = useState(post?.title ?? '');
  const [slug,setSlug] = useState(post?.slug ?? '');
  const [keyword,setKeyword] = useState(post?.keyword ?? '');
  const [description,setDescription] = useState(post?.description ?? '');
  const [body,setBody] = useState(post?.body ?? '');
  const [importing,setImporting] = useState(false);
  const [importMessage,setImportMessage] = useState('');
  const [customSlug,setCustomSlug] = useState(Boolean(post));
  const topic = topics.find(([name]) => normalize(name) === normalize(keyword));
  const inText = (value: string) => Boolean(keyword.trim()) && normalize(value).includes(normalize(keyword));
  const changeTitle = (value: string) => {
    setTitle(value);
    if (!customSlug) setSlug(value.trim() ? slugify(value).slice(0,100).replace(/-$/,'') : '');
  };
  const loadWord = async (file: File) => {
    if ((title || keyword || description || body) && !window.confirm('Nhập Word sẽ thay nội dung bài và các trường SEO có trong tệp. Tiếp tục?')) return;
    setImporting(true);
    setImportMessage('');
    try {
      const {importWord} = await import('./import-word');
      const imported = await importWord(file);
      if (imported.title !== undefined) changeTitle(imported.title);
      if (imported.keyword !== undefined) setKeyword(imported.keyword);
      if (imported.description !== undefined) setDescription(imported.description);
      setBody(imported.body);
      setImportMessage('Đã nhập nội dung Word. Kiểm tra lại và chọn lưu nháp hoặc đăng bài.');
    } catch (error) {
      setImportMessage(error instanceof Error ? error.message : 'Chưa đọc được tệp Word.');
    } finally {
      setImporting(false);
    }
  };
  const path = `/blog/${slug || 'duong-dan-bai-viet'}`;

  return <section className="admin-panel"><h2>{post ? 'Chỉnh sửa bài' : 'Soạn bài mới'}</h2>
    <div className="editor-fields">
      <label>Nhập bài từ Word
        <input type="file" accept=".docx" disabled={importing || pending} onChange={event=>{
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) void loadWord(file);
        }}/>
      </label>
      <small>Word .docx tối đa 5 MB. Hỗ trợ văn bản và đề mục.</small>
      {importing && <p role="status">Đang đọc tệp Word…</p>}
      {importMessage && <p role="status">{importMessage}</p>}
    </div>
    <details open><summary>Hướng dẫn SEO</summary>
      <ol>
        <li>Chọn một từ khóa chính. Dùng từ khóa tự nhiên ở tiêu đề, mô tả hoặc đoạn mở đầu khi phù hợp.</li>
        <li>Chia nội dung theo câu hỏi của khách. Thêm chi tiết công trình thật như vật liệu, kích thước và điều kiện lắp đặt.</li>
        <li>Viết mô tả riêng cho từng bài. Các khoảng độ dài bên dưới là gợi ý biên tập.</li>
      </ol>
    </details>
    <form action={action} className="editor-fields">
      <input type="hidden" name="id" value={post?.id ?? ''}/>
      <input type="hidden" name="version" value={post?.updated_at ?? ''}/>
      <label>Chủ đề gợi ý<select value={topic?.[0] ?? ''} onChange={e=>setKeyword(e.target.value)}>
        <option value="">Chọn chủ đề hoặc nhập từ khóa riêng</option>
        {topics.map(([name])=><option key={name}>{name}</option>)}
      </select></label>
      <label>Từ khóa chính<input name="keyword" required minLength={2} maxLength={100} value={keyword} onChange={e=>setKeyword(e.target.value)}/></label>
      {topic && <div>
        <p><strong>Tiêu đề gợi ý</strong> {topic[1]}</p>
        <button type="button" onClick={()=>changeTitle(topic[1])}>Dùng tiêu đề gợi ý</button>
        <p><strong>Dàn ý gợi ý</strong></p><ul>{topic.slice(2).map(item=><li key={item}>{item}</li>)}</ul>
        <button type="button" onClick={()=>setBody(current=>[current.trimEnd(),...topic.slice(2).map(item=>`## ${item}`)].filter(Boolean).join('\n\n'))}>Chèn dàn ý</button>
      </div>}
      <label>Tiêu đề bài viết<input name="title" required minLength={5} maxLength={120} value={title} onChange={e=>changeTitle(e.target.value)}/></label>
      <label>Đường dẫn bài viết<input name="slug" required maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug} onChange={e=>{setCustomSlug(true);setSlug(e.target.value);}}/></label>
      <label>Mô tả SEO<textarea name="description" required minLength={10} maxLength={250} rows={3} value={description} onChange={e=>setDescription(e.target.value)}/></label>
      <label>Nội dung bài viết<textarea name="body" required minLength={20} maxLength={50000} rows={14} value={body} onChange={e=>setBody(e.target.value)}/>
        <small>Dùng ## cho đề mục chính và ### cho đề mục phụ. Mỗi đoạn viết trên một dòng.</small>
      </label>
      <section aria-label="Xem trước SEO">
        <h3>Xem trước kết quả tìm kiếm</h3>
        <p><strong>{title || 'Tiêu đề bài viết'} | Color C</strong><br/>{path}<br/>{description || 'Mô tả bài viết'}</p>
        <ul>
          <li>Tiêu đề {title.length} ký tự. Gợi ý khoảng 40–60 ký tự.</li>
          <li>Mô tả {description.length} ký tự. Gợi ý khoảng 120–160 ký tự.</li>
          <li>{inText(title) ? 'Đã có từ khóa chính trong tiêu đề.' : 'Cân nhắc đưa từ khóa chính vào tiêu đề nếu tự nhiên.'}</li>
          <li>{inText(description) ? 'Đã có từ khóa chính trong mô tả.' : 'Cân nhắc nhắc đến chủ đề chính trong mô tả.'}</li>
          <li>{/^## /m.test(body) ? 'Đã có đề mục chính.' : 'Thêm đề mục chính để người đọc dễ theo dõi.'}</li>
        </ul>
      </section>
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button className="button" type="submit" name="published" value="draft" disabled={pending || importing}>{post?.published ? 'Gỡ đăng và lưu nháp' : 'Lưu bản nháp'}</button>
        <button className="button" type="submit" name="published" value="publish" disabled={pending || importing}>{post?.published ? 'Cập nhật bài đã đăng' : 'Đăng bài'}</button>
      </div>
      {pending && <p role="status">Đang lưu bài…</p>}
    </form>
  </section>;
}
