'use client';

import { useEffect, useState } from 'react';

const slideInterval = 3000;
const mobilePhotos: Record<string, string> = {
  '/media/banner-circle-k.webp':'/media/catalog-circle.webp',
  '/media/banner-byvee-son.webp':'/media/du-an-byvee-style.webp',
  '/media/banner-ochao-windat.webp':'/media/du-an-ochao.webp',
};

export function CoverSlideshow({images, name, english}: {images: string[]; name: string; english:boolean}) {
  const [{current, previous}, setSlide] = useState({current:0, previous:-1});
  const [autoPlay,setAutoPlay] = useState(false);
  const [focused,setFocused] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setAutoPlay(!preference.matches && !document.hidden);
    sync();
    preference.addEventListener('change',sync);
    document.addEventListener('visibilitychange',sync);
    return () => {
      preference.removeEventListener('change',sync);
      document.removeEventListener('visibilitychange',sync);
    };
  }, []);

  useEffect(() => {
    if (!autoPlay || focused || images.length < 2) return;
    const timer = window.setTimeout(() => {
      setSlide(({current}) => ({current:(current+1)%images.length,previous:current}));
    },slideInterval);
    return () => window.clearTimeout(timer);
  }, [current,images.length,autoPlay,focused]);

  if (!images.length) return null;
  return <>
    <figure className="cc-banner-media" aria-label={english ? `Cover images for ${name}` : `Ảnh bìa ${name}`}>
      {images.map((src,index)=><div key={src + index} className="cc-banner-slide"
        data-state={index===current ? 'current' : index===previous ? 'previous' : 'inactive'}
        data-entering={index===current && previous>=0} aria-hidden={index!==current}>
        <picture>
          {mobilePhotos[src] && <source media="(max-width: 700px)" srcSet={mobilePhotos[src]}/>}
          <img src={src} alt={english ? `Cover ${index+1} of ${name}` : `Ảnh bìa ${index+1} của ${name}`}
          fetchPriority={index===0 ? 'high' : 'low'} decoding="async"/>
        </picture>
      </div>)}
    </figure>
    <div className="cc-banner-lines" aria-hidden="true"><span/><span/></div>
    {images.length>1 && <div className="cc-banner-controls" data-running={autoPlay && !focused} role="group" aria-label={english ? 'Select cover image' : 'Chọn ảnh bìa'}
      onFocus={()=>setFocused(true)} onBlur={event=>{if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);}}>
      {images.map((_,index)=><button type="button" key={index} aria-current={index===current ? 'true' : undefined}
        aria-label={english ? `Show image ${index+1}` : `Xem ảnh ${index+1}`}
        onClick={()=>setSlide(slide=>index===slide.current ? slide : {current:index,previous:slide.current})}><span/></button>)}
    </div>}
  </>;
}
