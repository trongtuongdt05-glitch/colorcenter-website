'use client';

import { useActionState, useRef, useState } from 'react';
import type { BlogImage, BlogPost } from '../../../lib/blog';
import { slugify } from '../../../lib/site-navigation';
import { deleteBlogPost, saveBlogPost } from './actions';

import './blog-editor.css';
import { BlogVideo, youtubeVideo } from '../../_components/blog-video';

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
  const [deleteError, deleteAction, deleting] = useActionState(deleteBlogPost,'');
  const [error, action, pending] = useActionState(saveBlogPost,'');
  const [title,setTitle] = useState(post?.title ?? '');
  const [slug,setSlug] = useState(post?.slug ?? '');
  const [keyword,setKeyword] = useState(post?.keyword ?? '');
  const [description,setDescription] = useState(post?.description ?? '');
  const [body,setBody] = useState(post?.body ?? '');
  const [images,setImages] = useState<BlogImage[]>(post?.images ?? []);
  const [uploading,setUploading] = useState(false);
  const [imageMessage,setImageMessage] = useState('');
  const [importing,setImporting] = useState(false);
  const [importMessage,setImportMessage] = useState('');
  const [customSlug,setCustomSlug] = useState(Boolean(post));
  const area = useRef<HTMLTextAreaElement>(null);
  const selection = useRef({start:0,end:0});
  const [videoMode,setVideoMode] = useState(false);
  const [linkOpen,setLinkOpen] = useState(false);
  const [caption,setCaption] = useState('');
  const [address,setAddress] = useState('');
  const [linkError,setLinkError] = useState('');
  function rememberSelection() {
    const field = area.current;
    if (field) selection.current = {start:field.selectionStart,end:field.selectionEnd};
  }
  function insert(text:string) {
    const {start,end} = selection.current;
    setBody(body.slice(0,start) + text + body.slice(end));
    requestAnimationFrame(() => {
      area.current?.focus();
      area.current?.setSelectionRange(start + text.length,start + text.length);
      rememberSelection();
    });
  }
  function changePhotoOrder(next:BlogImage[]) {
    setBody(current => current.replace(/^\s*\[ẢNH (\d+)\][ \t]*$/gimu, (marker,n) => {
      const old = images[Number(n)-1];
      if (!old) return marker;
      const pos = next.indexOf(old);
      return pos > 0 ? '[ẢNH ' + (pos+1) + ']' : '';
    }));
    setImages(next);
  }
  function addLink() {
    if (videoMode) {
      if (!youtubeVideo(address)) { setLinkError('Hãy dán liên kết video YouTube hoặc YouTube Shorts.'); return; }
      insert('\n\n[Xem trên YouTube](' + address.trim().replace(/\)/g,'%29') + ')\n\n');
      setLinkOpen(false);
      return;
    }
    try {
      const url = new URL(address.trim());
      if (!['https:','http:'].includes(url.protocol) || !caption.trim() || /[\[\]\n]/.test(caption)) throw Error();
      insert('[' + caption.trim() + '](' + url.href.replace(/\(/g,'%28').replace(/\)/g,'%29') + ')');
      setLinkOpen(false);
    } catch {
      setLinkError('Nhập tên liên kết và địa chỉ đầy đủ bắt đầu bằng https:// hoặc http://.');
    }
  }
  const topic = topics.find(([name]) => normalize(name) === normalize(keyword));
  const inText = (value: string) => Boolean(keyword.trim()) && normalize(value).includes(normalize(keyword));
  const changeTitle = (value: string) => {
    setTitle(value);
    if (!customSlug) setSlug(value.trim() ? slugify(value).slice(0,100).replace(/-$/,'') : '');
  };
  const loadWord = async (file: File) => {
    if ((title || keyword || description || body || images.length) && !window.confirm('Nhập Word sẽ thay nội dung bài và các trường SEO có trong tệp. Tiếp tục?')) return;
    setImporting(true);
    setImportMessage('');
    try {
      const {importWord} = await import('./import-word');
      const imported = await importWord(file);
      const importedImages = [];
      for (const photo of imported.photos) importedImages.push({url:await sendPhoto(photo.file),alt:photo.alt});
      if (importedImages.length) setImages(importedImages);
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
  const sendPhoto = async (file: File) => {
    if (file.size > 4 * 1024 * 1024) throw new Error('Ảnh vượt giới hạn 4 MB.');
    const form = new FormData();
    form.append('image',file);
    const response = await fetch('/api/admin-media',{method:'POST',body:form});
    if (!response.ok) throw new Error('Chưa tải được ảnh lên kho ảnh.');
    const {url} = await response.json() as {url:string};
    return url;
  };
  const uploadPhotos = async (files: File[]) => {
    if (images.length + files.length > 10) { setImageMessage('Mỗi bài có tối đa 10 ảnh.'); return; }
    setUploading(true);
    setImageMessage('');
    let failed = 0;
    for (const file of files) {
      try {
        const url = await sendPhoto(file);
        setImages(current=>[...current,{url,alt:''}]);
      } catch { failed++; }
    }
    setImageMessage(failed ? `${failed} ảnh chưa tải được. Kiểm tra định dạng và giới hạn 4 MB.` : 'Đã tải ảnh. Lưu bài để áp dụng.');
    setUploading(false);
  };
  const path = `/blog/${slug || 'duong-dan-bai-viet'}`;

  return <section className="admin-panel blog-studio"><h2>{post ? 'Chỉnh sửa bài' : 'Soạn bài mới'}</h2>
    <div className="editor-fields blog-group">
      <label>Nhập bài từ Word
        <input type="file" accept=".docx" disabled={importing || uploading || pending || deleting} onChange={event=>{
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) void loadWord(file);
        }}/>
      </label>
      <small>Word .docx tối đa 5 MB. Hỗ trợ văn bản và đề mục và ảnh nhúng. Ảnh đầu tiên dùng làm ảnh bìa.</small>
      {importing && <p role="status">Đang đọc tệp Word…</p>}
      {importMessage && <p role="status">{importMessage}</p>}
    </div>
    <details><summary>Hướng dẫn SEO</summary>
      <ol>
        <li>Chọn một từ khóa chính. Dùng từ khóa tự nhiên ở tiêu đề, mô tả hoặc đoạn mở đầu khi phù hợp.</li>
        <li>Chia nội dung theo câu hỏi của khách. Thêm chi tiết công trình thật như vật liệu, kích thước và điều kiện lắp đặt.</li>
        <li>Viết mô tả riêng cho từng bài. Các khoảng độ dài bên dưới là gợi ý biên tập.</li>
      </ol>
    </details>
    <form action={action} className="editor-fields">
      <input type="hidden" name="id" value={post?.id ?? ''}/>
      <input type="hidden" name="version" value={post?.updated_at ?? ''}/>
      <section className="blog-group seo"><h3>Thông tin bài viết và SEO</h3><label>Chủ đề gợi ý<select value={topic?.[0] ?? ''} onChange={e=>setKeyword(e.target.value)}>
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
      </section><fieldset className="blog-group media" id="blog-photos" disabled={uploading || importing || pending || deleting}>
        <legend>Ảnh bìa và ảnh công trình</legend>
        <input type="hidden" name="images" value={JSON.stringify(images)}/>
        <label>Tải ảnh JPG, PNG hoặc WebP<input id="blog-photo-input" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={e=>{
          const files = Array.from(e.currentTarget.files ?? []);
          e.currentTarget.value = '';
          if (files.length) void uploadPhotos(files);
        }}/></label>
        <small>Ảnh đầu là ảnh bìa. Dùng [ẢNH 2], [ẢNH 3] trên dòng riêng trong bài để đặt ảnh theo thứ tự tải lên.</small>
        {images.map((photo,index)=><div key={photo.url} style={{marginBlock:'12px'}}>
          <img src={photo.url} alt="" width={144} style={{height:88,objectFit:'cover'}}/>
          <label>{index === 0 ? 'Mô tả ảnh bìa' : `Mô tả ảnh ${index + 1}`}<input maxLength={180} value={photo.alt} onChange={e=>setImages(current=>current.map(item=>item.url === photo.url ? {...item,alt:e.target.value} : item))}/></label>
          {index > 0 && <button type="button" onClick={()=>{rememberSelection();insert('\n\n[ẢNH '+(index+1)+']\n\n');}}>Chèn ảnh vào bài</button>}
          {index > 0 && <button type="button" onClick={()=>changePhotoOrder([photo,...images.filter(item=>item !== photo)])}>Đặt làm ảnh bìa</button>}
          <button type="button" onClick={()=>changePhotoOrder(images.filter(item=>item !== photo))}>Bỏ ảnh</button>
        </div>)}
      </fieldset>
      {(uploading || imageMessage) && <p role="status">{uploading ? 'Đang tải ảnh…' : imageMessage}</p>}
      <section className="blog-group writing"><h3>Soạn nội dung</h3>
      <div className="tools">
        <button type="button" onClick={()=>{rememberSelection();setVideoMode(false);setCaption(body.slice(selection.current.start,selection.current.end));setAddress('');setLinkError('');setLinkOpen(true);}}>Chèn liên kết</button>
        <button type="button" onClick={()=>{rememberSelection();setVideoMode(true);setAddress('');setLinkError('');setLinkOpen(true);}}>Chèn video YouTube</button>
        <button type="button" disabled={uploading || importing || pending} onClick={()=>document.getElementById('blog-photo-input')?.click()}>Tải ảnh lên</button>
      </div>
      {linkOpen && <div className="link-fields" onKeyDown={e=>{if(e.key==='Escape')setLinkOpen(false);if(e.key==='Enter' && e.target instanceof HTMLInputElement){e.preventDefault();addLink();}}}>
        {!videoMode && <label>Chữ hiển thị<input autoFocus value={caption} onChange={e=>setCaption(e.target.value)}/></label>}
        <label>{videoMode ? 'Link video YouTube hoặc Shorts' : 'Địa chỉ liên kết'}<input autoFocus={videoMode} inputMode="url" placeholder="https://" value={address} onChange={e=>setAddress(e.target.value)}/></label>
        {videoMode && <BlogVideo address={address} title="Xem trước video YouTube"/>}
        {linkError && <small role="alert">{linkError}</small>}
        <div className="tools"><button type="button" onClick={addLink}>Chèn vào bài</button><button type="button" onClick={()=>setLinkOpen(false)}>Hủy</button></div>
      </div>}
      <label>Nội dung bài viết<textarea ref={area} name="body" required minLength={20} maxLength={50000} rows={14} value={body} onChange={e=>setBody(e.target.value)}/>
        <small>Dùng ## cho đề mục chính và ### cho đề mục phụ. Mỗi đoạn viết trên một dòng.</small>
      </label>
      </section><section className="blog-group seo" aria-label="Xem trước SEO">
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
        <button className="button" type="submit" name="published" value="draft" disabled={pending || importing || uploading || deleting}>{post?.published ? 'Gỡ đăng và lưu nháp' : 'Lưu bản nháp'}</button>
        <button className="button" type="submit" name="published" value="publish" disabled={pending || importing || uploading || deleting}>{post?.published ? 'Cập nhật bài đã đăng' : 'Đăng bài'}</button>
      </div>
      {pending && <p role="status">Đang lưu bài…</p>}
    </form>
    {post && <form action={deleteAction} onSubmit={event=>{
      if (!window.confirm(`Xóa vĩnh viễn bài “${post.title}”?`)) event.preventDefault();
    }} style={{marginTop:'1rem'}}>
      <input type="hidden" name="id" value={post.id}/>
      <input type="hidden" name="version" value={post.updated_at}/>
      <button type="submit" disabled={deleting || pending || importing || uploading}>{deleting ? 'Đang xóa…' : 'Xóa bài viết'}</button>
      {deleteError && <p role="alert">{deleteError}</p>}
    </form>}
  </section>;
}
