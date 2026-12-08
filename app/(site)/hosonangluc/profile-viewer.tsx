'use client';

import { useEffect, useState } from 'react';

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

const interval = 3000;
const slideUrl = (source:number) => `/media/ho-so-nang-luc/trang-${String(source).padStart(2,'0')}.webp`;

export function ProfileViewer() {
  const [current,setCurrent] = useState(0);
  const [playing,setPlaying] = useState(false);
  const [visible,setVisible] = useState(true);
  const [zoom,setZoom] = useState(false);
  const [source,title] = slides[current];

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPlaying(!preference.matches);
    const reduceMotion = () => { if (preference.matches) setPlaying(false); };
    const syncVisibility = () => setVisible(!document.hidden);
    syncVisibility();
    preference.addEventListener('change',reduceMotion);
    document.addEventListener('visibilitychange',syncVisibility);
    return () => {
      preference.removeEventListener('change',reduceMotion);
      document.removeEventListener('visibilitychange',syncVisibility);
    };
  }, []);

  useEffect(() => {
    if (!playing || !visible || zoom) return;
    const timer = window.setTimeout(() => setCurrent(index=>(index+1)%slides.length),interval);
    return () => window.clearTimeout(timer);
  },[current,playing,visible,zoom]);

  useEffect(() => {
    const image = new Image();
    image.src = slideUrl(slides[(current+1)%slides.length][0]);
  },[current]);

  function select(index:number) {
    setCurrent((index+slides.length)%slides.length);
    setZoom(false);
  }

  return <section className="cc-profile" lang="vi">
    <header className="cc-profile-heading">
      <div>
        <h1>HỒ SƠ NĂNG LỰC</h1>
        <p>Khám phá năng lực thiết kế, in ấn và thi công quảng cáo của Color C.</p>
      </div>
      <a className="cc-profile-home" href="/"><span aria-hidden="true">⌂</span> Trang chủ</a>
    </header>
    <div className="cc-profile-stage" data-zoom={zoom} tabIndex={0} role="region"
      aria-label="Ảnh hồ sơ. Dùng phím mũi tên để chuyển trang."
      onKeyDown={event=>{
        if (zoom || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
        event.preventDefault();
        select(current+(event.key === 'ArrowRight' ? 1 : -1));
      }}>
      <img key={source} src={slideUrl(source)} alt={title} decoding="async"/>
    </div>
    <div className="cc-profile-caption">
      <p aria-live={playing ? 'off' : 'polite'}><span>{String(current+1).padStart(2,'0')} / {slides.length}</span> {title}</p>
      <div className="cc-profile-progress" aria-hidden="true">
        {playing && visible && !zoom && <span key={current} style={{animationDuration:`${interval}ms`}}/>}
      </div>
    </div>
    <div className="cc-profile-controls">
      <div className="cc-profile-arrows">
        <button type="button" aria-label="Trang trước" onClick={()=>select(current-1)} title="Trang trước"><span className="cc-profile-icon cc-icon-prev" aria-hidden="true"/></button>
        <button className="cc-profile-play" type="button" aria-label={playing ? 'Tạm dừng' : 'Phát'} title={playing ? 'Tạm dừng' : 'Phát'} onClick={()=>{
          setZoom(false);
          setPlaying(value=>!value);
        }}><span className={playing ? 'cc-profile-icon cc-icon-pause' : 'cc-profile-icon cc-icon-play'} aria-hidden="true"/></button>
        <button type="button" aria-label="Trang sau" onClick={()=>select(current+1)} title="Trang sau"><span className="cc-profile-icon cc-icon-next" aria-hidden="true"/></button>
      </div>
      <div className="cc-profile-tools">
        <button type="button" aria-label={zoom ? 'Thu nhỏ' : 'Phóng to'} title={zoom ? 'Thu nhỏ' : 'Phóng to'} aria-pressed={zoom} onClick={()=>{
          if (!zoom) setPlaying(false);
          setZoom(value=>!value);
        }}><span className="cc-profile-icon cc-icon-zoom" aria-hidden="true">{zoom ? '−' : '+'}</span></button>
        <select aria-label="Chọn trang hồ sơ" value={current} onChange={event=>{
          setPlaying(false);
          select(Number(event.target.value));
        }}>
          {slides.map(([page],index)=><option key={page} value={index}>{index+1} / {slides.length}</option>)}
        </select>
      </div>
    </div>
  </section>;
}
