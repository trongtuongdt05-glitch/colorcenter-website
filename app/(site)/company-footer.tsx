import type { ReactNode } from 'react';
import type { SiteContent } from '../../lib/colorcenter';
import { phoneUrl, quoteUrl } from '../../lib/site-navigation';
import './company-footer.css';

const icons = {
  services: <><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M8 5V3h8v2M3 11h18M10 11v2h4v-2"/></>,
  projects: <><rect x="3" y="6" width="18" height="15" rx="2"/><path d="M3 10h18M8 3h8v3M7 15h4m3 0h3"/></>,
  blog: <><path d="M4 4h13a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3V4Z"/><path d="M8 8h8M8 12h8M8 16h5"/></>,
  about: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></>,
  profile: <><path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/></>,
  contact: <><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H5l1.5-4A8.5 8.5 0 1 1 21 11.5Z"/><path d="M9 11.5h.01m3.5 0h.01m3.5 0h.01"/></>,
  phone: <path d="M7 3H4a1 1 0 0 0-1 1c0 9.4 7.6 17 17 17a1 1 0 0 0 1-1v-3l-5-2-2 2a14 14 0 0 1-7-7l2-2-2-5Z"/>,
  email: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
  location: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6"/>,
} satisfies Record<string, ReactNode>;

type IconName = keyof typeof icons;

function FooterIcon({name}: {name: IconName}) {
  return <svg className="cc-footer-icon" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>;
}

const links: {href: string; vi: string; en: string; icon: IconName}[] = [
  {href:'/dich-vu', vi:'Dịch vụ', en:'Services', icon:'services'},
  {href:'/du-an', vi:'Dự án', en:'Projects', icon:'projects'},
  {href:'/blog', vi:'Blog Color C', en:'Color C Blog', icon:'blog'},
  {href:'/gioi-thieu', vi:'Giới thiệu', en:'About', icon:'about'},
  {href:'/hosonangluc', vi:'Hồ sơ năng lực', en:'Company profile', icon:'profile'},
  {href:'/lien-he', vi:'Liên hệ', en:'Contact', icon:'contact'},
];

export function CompanyFooter({data, english}: {data: SiteContent; english: boolean}) {
  return <footer className="company-footer cc-footer">
    <div className="wrap cc-footer-grid">
      <div className="cc-footer-intro">
        <a className="cc-footer-brand" href="/" aria-label={english ? 'Color C home' : 'Trang chủ Color C'}>
          <img src="/media/logo.png" alt={data.name.trim() || "Color C"} width={84} height={84}/>
          <div><strong>COLOR C</strong><span>{english ? 'Advertising' : 'Thiết kế & thi công quảng cáo'}</span></div>
        </a>
        <p className="cc-footer-slogan">{english ? 'True to design. Built with precision. Stand out in color.' : 'Đúng thiết kế. Chuẩn thi công. Nổi bật sắc màu.'}</p>
        <a className="cc-footer-quote" href={quoteUrl()}>{english ? 'Request a quote' : 'Nhận tư vấn & báo giá'}<FooterIcon name="arrow"/></a>
      </div>
      <nav className="cc-footer-section" aria-label={english ? 'Footer navigation' : 'Điều hướng cuối trang'}>
        <h2>{english ? 'Explore Color C' : 'Khám phá Color C'}</h2>
        <ul className="cc-footer-links">
          {links.map(link => <li key={link.href}><a href={link.href}><FooterIcon name={link.icon}/><span>{english ? link.en : link.vi}</span></a></li>)}
        </ul>
      </nav>
      <div className="cc-footer-section">
        <h2>{english ? 'Contact us' : 'Thông tin liên hệ'}</h2>
        <ul className="cc-footer-contacts">
          <li><span className="cc-footer-contact-icon"><FooterIcon name="phone"/></span><div><span>Hotline</span><a href={phoneUrl(data.phone)}>{data.phone}</a></div></li>
          <li><span className="cc-footer-contact-icon"><FooterIcon name="email"/></span><div><span>Email</span><a href={`mailto:${data.email}`}>{data.email}</a></div></li>
          <li><span className="cc-footer-contact-icon"><FooterIcon name="location"/></span><div><span>{english ? 'Address' : 'Địa chỉ'}</span><p>{data.address}</p></div></li>
        </ul>
      </div>
    </div>
    <div className="wrap cc-footer-bottom">
      <span>© {new Date().getFullYear()} {data.name}. {english ? 'All rights reserved.' : 'Bảo lưu mọi quyền.'}</span>
      <span>{english ? 'Design · Printing · Construction' : 'Thiết kế · In ấn · Thi công'}</span>
    </div>
  </footer>;
}
