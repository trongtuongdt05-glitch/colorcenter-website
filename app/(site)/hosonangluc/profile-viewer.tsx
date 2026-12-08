'use client';

import { useState } from 'react';

const slides = [
  [1,'Bìa hồ sơ năng lực'],
  [3,'Mục lục'],
  [4,'Thư ngỏ'],
  [5,'Giới thiệu công ty'],
  [6,'Tầm nhìn, sứ mệnh và giá trị cốt lõi'],
  [7,'Lý do nên chọn Color C'],
  [8,'Năng lực nhân sự và máy móc'],
  [9,'Sản phẩm và dịch vụ chính'],
  [10,'Dự án tiêu biểu'],
  [11,'Thiết kế nội ngoại thất'],
  [12,'Thi công biển hiệu và ngoại thất'],
  [13,'Thiết kế và in ấn thương hiệu'],
  [14,'Sản phẩm gia công, biển và chữ nổi'],
  [15,'Hình ảnh công trình tiêu biểu'],
  [16,'Lời cảm ơn'],
] as const;

export function ProfileViewer() {
  const [current,setCurrent] = useState(0);
  const [zoom,setZoom] = useState(false);
  const [source,title] = slides[current];
  function select(index:number) {
    setCurrent(Math.min(slides.length-1,Math.max(0,index)));
    setZoom(false);
  }

  return <div className="cc-profile-viewer">
    <div className="cc-profile-controls">
      <div className="cc-profile-arrows">
        <button type="button" disabled={current === 0} onClick={()=>select(current-1)}>Trang trước</button>
        <button type="button" disabled={current === slides.length-1} onClick={()=>select(current+1)}>Trang sau</button>
      </div>
      <p aria-live="polite">Trang {current+1}/{slides.length} · {title}</p>
      <button type="button" aria-pressed={zoom} onClick={()=>setZoom(value=>!value)}>{zoom ? 'Thu nhỏ' : 'Phóng to'}</button>
    </div>
    <div key={current} className="cc-profile-stage" data-zoom={zoom} tabIndex={0} role="region"
      aria-label="Trang trình chiếu. Dùng phím mũi tên để chuyển trang khi ảnh chưa phóng to."
      onKeyDown={event=>{
        if (zoom || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
        event.preventDefault();
        select(current+(event.key === 'ArrowRight' ? 1 : -1));
        requestAnimationFrame(()=>document.getElementById('cc-profile-stage')?.focus({preventScroll:true}));
      }} id="cc-profile-stage">
      <img src={`/media/ho-so-nang-luc/trang-${String(source).padStart(2,'0')}.webp`} alt={title} decoding="async"/>
    </div>
    <label className="cc-profile-index">Mục lục hồ sơ
      <select value={current} onChange={event=>select(Number(event.target.value))}>
        {slides.map(([source,title],index)=><option key={source} value={index}>{index+1}. {title}</option>)}
      </select>
    </label>
  </div>;
}
