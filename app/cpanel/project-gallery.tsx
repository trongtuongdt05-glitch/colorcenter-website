'use client';

import { useState } from 'react';
import { projectPhotoLimit } from '../../lib/colorcenter';

async function optimizeProjectPhoto(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('Không đọc được ảnh. Hãy chọn ảnh JPG, PNG hoặc WebP.');
  });
  const canvas = document.createElement('canvas');
  try {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Trình duyệt chưa hỗ trợ xử lý ảnh.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const webp = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', .82));
    if (webp?.type !== 'image/webp') {
      if (file.size <= 4 * 1024 * 1024) return file;
      throw new Error('Trình duyệt chưa hỗ trợ xuất WebP cho ảnh lớn.');
    }
    if (file.type === 'image/webp' && scale === 1 && file.size <= webp.size) return file;
    return new File([webp], file.name.replace(/\.[^.]+$/, '') + '.webp', {type: webp.type});
  } finally {
    bitmap.close();
    canvas.width = canvas.height = 0;
  }
}

export async function uploadPhoto(file: File, optimize = false) {
  if (optimize) file = await optimizeProjectPhoto(file);
  if (file.size > 4 * 1024 * 1024) throw new Error('Ảnh vượt quá 4 MB.');
  const body = new FormData();
  body.append('image', file);
  const response = await fetch('/api/admin-media', {method:'POST', body});
  const result = await response.json().catch(() => ({})) as {error?:string; url?:string};
  if (!response.ok || !result.url) throw new Error(result.error || 'Tải ảnh chưa thành công.');
  return result.url;
}

export function ProjectGallery({cover, images, change, setUploading}: {
  cover: string;
  images: string[];
  change: (cover: string, images: string[]) => void;
  setUploading: (busy: boolean) => void;
}) {
  const [message,setMessage] = useState('');
  return <div className="project-gallery-editor">
    <label>Thư viện ảnh · {images.length}/{projectPhotoLimit}
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={images.length >= projectPhotoLimit} onChange={async event => {
        const input = event.currentTarget;
        const files = Array.from(input.files ?? []);
        input.value = '';
        if (!files.length) return;
        const selected = files.slice(0, projectPhotoLimit - images.length + Number(!cover));
        const uploaded: string[] = [];
        const failed: string[] = [];
        setUploading(true);
        try {
          for (const [index,file] of selected.entries()) {
            setMessage(`Đang tải ảnh ${index + 1}/${selected.length}…`);
            try { uploaded.push(await uploadPhoto(file, true)); }
            catch (error) { failed.push(`${file.name} (${error instanceof Error ? error.message : 'Không tải được'})`); }
          }
          if (uploaded.length) {
            const [first, ...rest] = uploaded;
            change(cover || first, [...images, ...(cover ? uploaded : rest)]);
          }
          setMessage([
            uploaded.length ? `Đã tải ${uploaded.length} ảnh. Bấm Lưu thay đổi.` : '',
            files.length > selected.length ? 'Một số ảnh vượt giới hạn số lượng.' : '',
            failed.length ? 'Chưa tải được: ' + failed.join(', ') : '',
          ].filter(Boolean).join(' '));
        } finally {
          setUploading(false);
        }
      }}/>
    </label>
    <p className="form-note">Chọn nhiều ảnh JPG, PNG hoặc WebP cùng lúc. Ảnh được tối ưu trước khi tải. Nếu chưa có ảnh đại diện, ảnh đầu tiên sẽ làm ảnh đại diện. Ba ảnh thư viện đầu xuất hiện cạnh ảnh đại diện trên trang chi tiết.</p>
    <div className="gallery-edit-grid">{images.map((image,index)=><div key={image + index}>
      <img src={image} alt={`Ảnh thư viện ${index + 1}`} loading="lazy"/>
      <button type="button" className="plain" disabled={index === 0} onClick={()=>{
        const reordered = [...images];
        [reordered[index - 1], reordered[index]] = [reordered[index], reordered[index - 1]];
        change(cover, reordered);
      }}>Đưa lên trước</button>
      <button type="button" className="plain" onClick={()=>change(cover, images.filter((_,i)=>i!==index))}>Gỡ ảnh {index + 1}</button>
    </div>)}</div>
    <p role="status">{message}</p>
  </div>;
}
