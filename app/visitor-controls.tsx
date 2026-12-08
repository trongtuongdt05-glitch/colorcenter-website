'use client';

import { useEffect, useRef, useState } from 'react';
import type { SiteContent } from '../lib/colorcenter';

type Project = SiteContent['projects'][number] & {slug: string};

function ProjectCard({item,english = false}: {item: Project; english?:boolean}) {
  return <article>{item.image && <img className={item.category === 'Dự án mẫu' ? 'sample-project-image' : undefined} src={item.image} alt={item.title} loading="lazy"/>}<div><p className="kicker">{item.category}</p><h3><a href={`/du-an/${item.slug}`}>{item.title}</a></h3><p>{item.description}</p><a className="text-link project-link" href={`/du-an/${item.slug}`} aria-label={`${english ? 'View project' : 'Xem dự án'} ${item.title}`}>{english ? 'View project' : 'Xem dự án'}</a></div></article>;
}

export function ProjectCarousel({projects,english = false}: {projects: Project[]; english?:boolean}) {
  const list = useRef<HTMLDivElement>(null);
  const carousel = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({previous:false, next:false});

  useEffect(() => {
    const track = list.current;
    if (!track) return;
    const update = () => setEdges({
      previous: track.scrollLeft > 1,
      next: track.scrollLeft + track.clientWidth < track.scrollWidth - 1,
    });
    const observer = new ResizeObserver(update);
    observer.observe(track);
    track.addEventListener('scroll', update, {passive:true});
    update();
    return () => {
      observer.disconnect();
      track.removeEventListener('scroll', update);
    };
  }, [projects.length]);

  useEffect(() => {
    const track = list.current;
    const container = carousel.current;
    if (!track || !container || projects.length < 2) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let lastScroll = -Infinity;
    const rememberScroll = () => { lastScroll = performance.now(); };
    const advance = () => {
      if (document.hidden || preference.matches || container.matches(':hover, :focus-within')) return;
      if (performance.now() - lastScroll < 2000) return;
      const bounds = track.getBoundingClientRect();
      if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) return;
      const max = track.scrollWidth - track.clientWidth;
      const first = track.children[0]?.getBoundingClientRect();
      const second = track.children[1]?.getBoundingClientRect();
      if (max <= 1 || !first || !second) return;
      const left = track.scrollLeft >= max - 1 ? 0 : Math.min(max,track.scrollLeft + second.left - first.left);
      track.scrollTo({left,behavior:'smooth'});
    };
    track.addEventListener('scroll',rememberScroll,{passive:true});
    const timer = window.setInterval(advance,3000);
    return () => {
      window.clearInterval(timer);
      track.removeEventListener('scroll',rememberScroll);
    };
  }, [projects.length]);

  function move(direction: number) {
    const track = list.current;
    const first = track?.children[0]?.getBoundingClientRect();
    const second = track?.children[1]?.getBoundingClientRect();
    if (track && first && second) track.scrollBy({left:direction * (second.left - first.left)});
  }

  return <div ref={carousel} className="project-carousel">
    {(edges.previous || edges.next) && <button type="button" className="project-step" aria-label={english ? "Previous project" : "Xem dự án phía trước"} disabled={!edges.previous} onClick={() => move(-1)}>‹</button>}
    <div ref={list} className="project-grid project-track" role="region" aria-label={english ? "Scrollable project list" : "Danh sách dự án cuộn ngang"} tabIndex={0}>
      {projects.map(item => <ProjectCard key={item.slug} item={item} english={english}/>)}
    </div>
    {(edges.previous || edges.next) && <button type="button" className="project-step" aria-label={english ? "Next project" : "Xem dự án tiếp theo"} disabled={!edges.next} onClick={() => move(1)}>›</button>}
  </div>;
}

export function Showcase({projects, showFilters = true}: {projects: Project[]; showFilters?: boolean}) {
  const [category, setCategory] = useState('');
  const categories = [...new Set(projects.map(item => item.category))];
  return <>
    {showFilters && categories.length > 1 && <div className="filters" aria-label="Lọc dự án">{['', ...categories].map(name => <button type="button" className="pill" key={name} aria-pressed={category === name} onClick={() => setCategory(name)}>{name || 'Tất cả'}</button>)}</div>}
    <div className="project-grid portfolio-grid">{projects.filter(item => !category || item.category === category).map(item => <ProjectCard key={item.slug} item={item}/>)}</div>
  </>;
}

export function InquiryForm({services}: {services: string[]}) {
  const [status, setStatus] = useState('');
  const [pending, setPending] = useState(false);
  const [service, setService] = useState('');
  useEffect(() => {
    const option = new URLSearchParams(location.search).get('dich-vu');
    if (option && services.includes(option)) setService(option);
  }, [services]);

  return <form className="quote" onSubmit={async event => {
    event.preventDefault();
    const form = event.currentTarget;
    setPending(true);
    setStatus('');
    try {
      const response = await fetch('/api/inquiries', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(Object.fromEntries(new FormData(form)))});
      if (!response.ok) {
        const data = await response.json().catch(() => ({})) as {error?:string};
        setStatus(data.error || 'Gửi chưa thành công. Vui lòng thử lại hoặc nhắn Zalo.');
        return;
      }
      form.reset();
      setService('');
      setStatus('Color Center đã nhận được yêu cầu của bạn.');
    } catch {
      setStatus('Chưa kết nối được. Vui lòng thử lại hoặc nhắn Zalo.');
    } finally {
      setPending(false);
    }
  }}><h3>Gửi yêu cầu báo giá</h3><div className="form-grid">
    <label>Họ tên<input name="name" autoComplete="name" required minLength={2} maxLength={100}/></label>
    <label>Số điện thoại<input name="phone" type="tel" autoComplete="tel" required minLength={8} maxLength={24}/></label>
  </div><label>Dịch vụ<select name="service" value={service} onChange={event=>setService(event.target.value)}><option value="">Chưa chọn</option>{services.map((name,i)=><option key={i}>{name}</option>)}</select></label>
  <label>Nội dung yêu cầu<textarea name="message" required minLength={5} maxLength={1800} rows={4} placeholder="Ví dụ: Bảng hiệu chữ nổi cho cửa hàng, ngang 4 m."/></label>
  <input hidden name="website" tabIndex={-1} autoComplete="off"/>
  <p className="form-note">Color Center dùng thông tin bạn gửi để liên hệ tư vấn và báo giá.</p>
  <button className="button" disabled={pending}>{pending ? 'Đang gửi…' : 'Gửi yêu cầu'}</button><div aria-live="polite">{status}</div>
  </form>;
}
