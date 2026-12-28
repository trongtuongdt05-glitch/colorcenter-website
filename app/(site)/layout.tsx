import Script from 'next/script';
import "./inner-pages.css";
import { AtelierMotion } from "./atelier-motion";
import { isEnglish, serviceEnglish } from '../../lib/site-language';
import { LanguageSwitch } from './language-switch';
import type { CSSProperties, ReactNode } from 'react';
import { getContent } from '../../lib/colorcenter-server';
import { phoneUrl, publicEntries, quoteUrl } from '../../lib/site-navigation';
import { ZaloLink } from './zalo-link';
import { Navigation } from './navigation';
import { CompanyFooter } from './company-footer';

export const dynamic = 'force-dynamic';

export default async function CompanyLayout({children}: {children: ReactNode}) {
  const {data} = await getContent();
  const en = await isEnglish();
  const ga = process.env.NEXT_PUBLIC_GA_ID?.trim();
  const services = publicEntries(data.services);
  return <div className="company-site" lang={en ? "en" : "vi"} style={{'--accent':data.accent} as CSSProperties}>
    <AtelierMotion/>
    {ga && /^G-[A-Z0-9]+$/.test(ga) && <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive"/>
      <Script id="color-c-ga4" strategy="afterInteractive">{`
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', '${ga}');
      `}</Script>
    </>}
    <a className="skip-link" href="#noi-dung">{en ? 'Skip to content' : 'Đến nội dung chính'}</a>
    <header className="masthead company-header">
      <div className="contact-bar"><div className="wrap contact-bar-inner">
        <span>{data.address}</span>
        <div><a href={phoneUrl(data.phone)}>{data.phone}</a><a href={`mailto:${data.email}`}>{data.email}</a></div>
      </div></div>
      <div className="wrap company-top">
        <a className="brand" href="/" aria-label={`${data.name} – Trang chủ`}>
          <img src="/media/logo.png" alt={data.name.trim() || "Color C"}/>
        </a>
        <Navigation services={services.map(({title,slug}) => ({title:en ? serviceEnglish(title) : title,slug}))} english={en}/>
        <div className="company-actions"><LanguageSwitch english={en}/><a className="button compact top-quote" href={quoteUrl()}>{en ? 'Get a quote' : 'Nhận báo giá'}</a></div>
      </div>
    </header>
    <main id="noi-dung" tabIndex={-1}>{children}</main>
    <CompanyFooter data={data} english={en}/>
    <ZaloLink href={data.zalo} floating/>
  </div>;
}
