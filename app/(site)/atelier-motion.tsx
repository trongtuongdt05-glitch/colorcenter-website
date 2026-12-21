'use client';
import {useEffect,useState} from 'react';
import {usePathname} from 'next/navigation';
import './atelier.css';

export function AtelierMotion({english}:{english:boolean}){
 const path=usePathname();
 const [paused,setPaused]=useState(false);
 useEffect(()=>{
  try{setPaused(localStorage.getItem('cc-atelier')==='off')}catch{}
 },[]);
 useEffect(()=>{
  const site=document.querySelector<HTMLElement>('.company-site');
  const art=document.querySelector<HTMLElement>('.atmosphere');
  if(!site||!art)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let id=0;
  const render=()=>{
   id=0;
   const y=Math.max(0,window.scrollY), h=innerHeight;
   const progress=Math.min(1,y/Math.max(1,document.documentElement.scrollHeight-h));
   art.style.setProperty('--read',String(progress));
   art.style.setProperty('--wave',Math.sin(progress*9).toFixed(4));
   art.style.setProperty('--drift',Math.cos(progress*11).toFixed(4));
   site.querySelector<HTMLElement>('.cc-banner-media')?.style.setProperty('--depth',Math.min(y*.13,h*.11)+'px');
  };
  const tick=()=>{if(!id)id=requestAnimationFrame(render)};
  const sync=()=>{
   const run=!paused&&!reduced.matches;
   site.classList.toggle('atelier-on',run);
   site.classList.toggle('atelier-off',!run);
   window.removeEventListener('scroll',tick);
   if(run){window.addEventListener('scroll',tick,{passive:true});tick()}
  };
  sync();reduced.addEventListener('change',sync);window.addEventListener('resize',tick);
  const ro=new ResizeObserver(tick);ro.observe(site);
  const io=new IntersectionObserver(entries=>entries.forEach(e=>{
   if(e.isIntersecting){e.target.classList.add('at-show');io.unobserve(e.target)}
  }),{rootMargin:'0px 0px -4% 0px'});
  const targets=site.querySelectorAll<HTMLElement>('main .cc-stat, main .partner-layout, main .section-heading, main .ccwork header, main .ccpanel, main .project-grid article, main .about-grid > *, main .location-section article, main .quote-banner-inner, main .ccstory section, main .ccstory aside, main .service, main .detail-layout, main .page-heading .wrap, main article figure, main .blog-card, main .ccstory > div > img, main .wrap > h2, main .project-gallery img, .cc-footer-grid > *');
  targets.forEach(el=>{
   if(el.getBoundingClientRect().top<innerHeight*.92)return;
   el.classList.add('at-ready');io.observe(el)
  });
  return ()=>{io.disconnect();ro.disconnect();cancelAnimationFrame(id);window.removeEventListener('scroll',tick);window.removeEventListener('resize',tick);reduced.removeEventListener('change',sync);site.classList.remove('atelier-on','atelier-off');targets.forEach(el=>el.classList.remove('at-ready','at-show'))};
 },[path,paused]);
 const label=english?(paused?'Enable scroll effects':'Disable scroll effects'):(paused?'Bật hiệu ứng cuộn':'Tắt hiệu ứng cuộn');
 return <>
 <div className="atmosphere" aria-hidden="true">
 {[0,1].map(k=><div key={k} className={'cc-print cc-side'+k}>
 <div className="cc-dots"/><svg viewBox="0 0 220 700" fill="none" stroke="currentColor" strokeWidth="1.4">
 <path strokeDasharray="4 8" d="M32 0V700M0 96H210M0 626H210"/>
 <path d="M23 50h18m-9-9v18M100 626h22m-11-11v22M32 124h32v32H32zM19 546h26m-13-13v26"/>
 {[0,1,2].map(i=><g key={i} transform={'translate('+(-14*i)+' '+(19*i)+')'}><path d="M-60 202L139 147Q160 142 160 162V365Q160 390 139 396L-60 451Z"/><path className="cc-trace" pathLength="100" d="M-60 202L139 147Q160 142 160 162V365Q160 390 139 396L-60 451Z"/></g>)}
 <path strokeWidth="7" d="M48 477l12-4m6-2 12-4m6-2 12-4m6-2 12-4"/>
 </svg></div>)}
 <div className="cc-ray"/>
 <div className="at-progress"/></div>
 <button className="at-toggle" aria-label={label} title={label} type="button" onClick={()=>{setPaused(!paused);try{localStorage.setItem('cc-atelier',paused?'on':'off')}catch{}}}>
 <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">{paused?<path d="M7 4l12 8-12 8Z"/>:<path d="M3 8q4-4 9 0t9 0M3 14q4-4 9 0t9 0"/>}</svg></button>
 </>
}
