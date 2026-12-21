import { ZaloLink } from '../zalo-link';
import { getContent } from '../../../lib/colorcenter-server';
import { phoneUrl } from '../../../lib/site-navigation';
import { InquiryForm } from '../../visitor-controls';
import { PageHeading } from '../sections';

export const metadata = {title: 'Liên hệ và nhận báo giá | Color Center'};

export default async function ContactPage() {
  const {data} = await getContent();
  return <>
    <PageHeading title="Liên hệ Color C" description="Gửi hạng mục, kích thước dự kiến và địa điểm thi công để được tư vấn phương án và báo giá."/>
    <section id="bao-gia" className="section cc-contact-section"><div className="wrap cc-contact-grid">
      <section className="cc-contact-card" aria-labelledby="cc-contact-title">
        <h2 id="cc-contact-title">Thông tin liên hệ</h2>
        <dl className="cc-contact-list">
          <div><dt>Điện thoại tư vấn</dt><dd><a href={phoneUrl(data.phone)}>{data.phone}<span aria-hidden="true">↗</span></a></dd></div>
          <div><dt>Email</dt><dd><a href={`mailto:${data.email}`}>{data.email}<span aria-hidden="true">↗</span></a></dd></div>
          <div><dt>Địa chỉ</dt><dd><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(data.address)}`} target="_blank" rel="noopener noreferrer" aria-label={`Xem bản đồ: ${data.address}`}>{data.address}<span aria-hidden="true">↗</span></a></dd></div>
        </dl>
        <ZaloLink href={data.zalo}/>
      </section>
      <InquiryForm services={data.services.filter(item => item.visible).map(item => item.title)}/>
    </div></section>
  </>;
}
