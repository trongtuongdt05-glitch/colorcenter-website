import {Solutions} from '../solutions';
import {ColorGuide,ccMeta} from '../color-seo';
import { getContent } from '../../../lib/colorcenter-server';
import { publicEntries } from '../../../lib/site-navigation';
import { PageHeading, QuoteBanner } from '../sections';

export const metadata = ccMeta("/dich-vu","Thi công quảng cáo Sài Gòn | Thiết kế và in ấn – Color C","Dịch vụ thi công quảng cáo tại Sài Gòn cho cửa hàng, showroom và doanh nghiệp. Xem các hạng mục bảng hiệu, gia công chữ, đèn LED và in ấn.");

export default async function ServicesPage() {
  const {data} = await getContent();
  return <>
    <PageHeading title="Thi công quảng cáo tại Sài Gòn" description="Thiết kế, gia công, in ấn và thi công cho cửa hàng, showroom và doanh nghiệp."/>
    <Solutions items={publicEntries(data.services)}/>
    <ColorGuide mode="list" data={data}/>
    <QuoteBanner/>
  </>;
}
