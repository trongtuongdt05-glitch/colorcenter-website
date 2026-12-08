'use client';

import { useEffect, useRef, useState } from 'react';

const stats = [
  {value:1000, vi:'Khách hàng đã phục vụ', en:'Customers served'},
  {value:100, vi:'Doanh nghiệp đã phục vụ', en:'Businesses served'},
  {value:2000, vi:'Dự án đã triển khai', en:'Projects delivered'},
  {value:5, vi:'Năm kinh nghiệm', en:'Years of experience'},
];

export function HomeStats({english}: {english:boolean}) {
  const section = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(1);

  useEffect(() => {
    const element = section.current;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!element || reducedMotion.matches || !('IntersectionObserver' in window)) return;

    let frame = 0;
    let start: number | undefined;
    const animate = (now: number) => {
      if (reducedMotion.matches) { setProgress(1); return; }
      start ??= now;
      const elapsed = Math.min((now - start) / 1050, 1);
      setProgress(1 - (1 - elapsed) ** 3);
      if (elapsed < 1) frame = requestAnimationFrame(animate);
    };
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      frame = requestAnimationFrame(animate);
    }, {threshold:.25});
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  const format = new Intl.NumberFormat(english ? 'en-US' : 'de-DE');
  return <section ref={section} className="cc-stats" aria-label={english ? 'Color C in numbers' : 'Color C qua những con số'}>
    <dl className="wrap cc-stats-grid">
      {stats.map(({value,vi,en})=><div className="cc-stat" key={vi}>
        <dt>{english ? en : vi}</dt>
        <dd>
          <span className="cc-stat-static">{format.format(value)}+</span>
          <span aria-hidden="true">{format.format(Math.round(value * progress))}<span className="cc-stat-plus">+</span></span>
        </dd>
      </div>)}
    </dl>
  </section>;
}
