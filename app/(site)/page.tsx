import { Signature } from './signature';
import {Solutions} from './solutions';
import {ColorGuide,ccMeta} from './color-seo';
import './home-banner.css';
import { isEnglish, serviceEnglish } from '../../lib/site-language';
import { defaults } from '../../lib/colorcenter';
import { redirect } from 'next/navigation';
import { getContent } from '../../lib/colorcenter-server';
import { publicEntries, quoteUrl } from '../../lib/site-navigation';
import { ProjectCarousel } from '../visitor-controls';
import { CoverSlideshow } from './cover-slideshow';
import { Partners } from './partners';
import { HomeStats } from './home-stats';
import { QuoteBanner } from './sections';
import { HomeLocations } from './home-locations';

export default async function Home({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const selection = (await searchParams)['dich-vu'];
  if (typeof selection === 'string' && selection) redirect(quoteUrl(selection));
  const {data} = await getContent();
  const en = await isEnglish();
  const t = (vi:string, english:string) => en ? english : vi;
  const descriptions = [
    'Storefront signs, lightboxes, corporate signage and dimensional lettering.',
    'LED and neon lighting for storefronts and interiors.',
    'Custom stainless steel lettering, acrylic letters, cards and menus.',
    'UV, latex and vinyl printing, plus menus, vouchers and catalogues.',
    'Logo design, promotional materials and brand identity systems.',
    'Interior and exterior design for shops, showrooms and cafés.',
  ];
  const services = publicEntries(data.services).map(item => {
    if (!en) return item;
    const index = defaults.services.findIndex(service => service.title === item.title && service.description === item.description);
    return {...item,title:serviceEnglish(item.title),description:descriptions[index] ?? item.description};
  });
  const projects = publicEntries(data.projects);
  const useBrandSlogan = data.title === defaults.title || data.title === 'Thi công quảng cáo cho mặt tiền nổi bật.';
  const slogan = en
    ? ['True to the design.', 'Built with care.', 'Made to stand out.']
    : ['Đúng thiết kế.', 'Chuẩn thi công.', 'Nổi bật sắc màu.'];
  const bannerIntro = data.subtitle === defaults.subtitle
    ? t('Color C thiết kế, gia công và lắp đặt bảng hiệu, chữ nổi và đèn LED cho cửa hàng, showroom và doanh nghiệp.',
        'Color C designs, fabricates and installs signage, dimensional lettering and LED lighting for stores, showrooms and businesses.')
    : data.subtitle;
  return <>
    <section className="home-hero cc-home-banner">
      <div className="cc-banner-technology" aria-hidden="true"/>
      <CoverSlideshow images={[data.hero, data.heroTwo, data.heroThree].filter(Boolean)} name={data.name} english={en}/>
      <div className="wrap cc-banner-layout">
      <div className="cc-banner-copy"><h1 className="cc-banner-kicker" style={{fontSize:"clamp(13px, 2vw, 17px)",lineHeight:1.4,whiteSpace:"normal",maxWidth:"100%",margin:"0 0 12px",color:"#ffac73",fontWeight:750,letterSpacing:".025em"}}>{t("Color C · Thi công quảng cáo tại TP.HCM","Color C · Signage design & installation")}</h1>
        <div data-cc-slogan="" style={{fontWeight:800}} className={useBrandSlogan ? 'cc-banner-slogan' : undefined}>
          {useBrandSlogan ? slogan.map(line => <span key={line}>{line}</span>) : data.title}
        </div>
        <p className="cc-banner-intro">{bannerIntro}</p>
        <div className="actions"><a className="button" href="/dich-vu">{t('Khám phá dịch vụ','Explore services')}</a><a className="button cc-banner-secondary" href="/du-an">{t('Xem dự án','View projects')}</a></div>
      </div>
    </div></section>
    <HomeStats english={en}/>
    <Partners english={en}/>
    <Solutions items={services} en={en} home/>
    {projects.length > 0 && <section id="du-an" className="section work"><div className="wrap">
      <div className="section-heading home-section-heading"><h2>{t('Dự án thi công','Completed projects')}</h2><a className="text-link" href="/du-an">{t('Tất cả dự án','All projects')}</a></div>
      <ProjectCarousel english={en} projects={projects}/>
    </div></section>}
    <Signature en={en} name={data.name} about={en && data.about===defaults.about ? 'Color Center designs, prints and installs signs. Share a storefront photo or a sketch for advice on materials and dimensions.' : data.about}/>
    <ColorGuide mode="home" data={data} en={true}/>
    <QuoteBanner english={en}/>
    <HomeLocations address={data.address} english={en}/>
  </>;
}

export const metadata = ccMeta("/","Thi công quảng cáo TP.HCM | Biển hiệu, in ấn – Color C","Color C thiết kế, in ấn và thi công bảng hiệu quảng cáo tại TP.HCM. Xem dự án chữ nổi, hộp đèn, biển LED và gửi ảnh mặt tiền để nhận tư vấn, báo giá chi tiết.");
