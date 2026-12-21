import {notFound} from 'next/navigation';
import {getContent} from '../../../../lib/colorcenter-server';
import {publicEntries,quoteUrl} from '../../../../lib/site-navigation';
import {ccMeta} from '../../color-seo';
import {PageHeading,ServiceGrid} from '../../sections';
import {copy} from '../../service-copy';
import {servicePhoto} from '../../service-images';
import './article.css';
type Props={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props){
 const {slug}=await params;
 const {data}=await getContent();
 const item=publicEntries(data.services).find(v=>v.slug===slug);
 if(!item)return {};
 const story=copy[slug];
 return ccMeta('/dich-vu/'+encodeURIComponent(slug),(story?.title||item.title)+' | Color C',story?.lead||item.description)
}
export default async function ServiceDetail({params}:Props){
 const {slug}=await params;
 const {data}=await getContent();
 const services=publicEntries(data.services);
 const item=services.find(v=>v.slug===slug);
 if(!item)notFound();
 const story=copy[slug],title=story?.title||item.title;
 const related=services.filter(v=>v.slug!==slug).sort((a,b)=>Number(b.slug===story?.next)-Number(a.slug===story?.next)).slice(0,3).map(v=>({...v,image:servicePhoto(v.image)}));
 const base='https://www.colorcenter.com.vn';
 const schema={'@context':'https://schema.org','@graph':[{'@type':'Service',name:title,url:base+'/dich-vu/'+slug,description:story?.lead||item.description,areaServed:'Thành phố Hồ Chí Minh',provider:{'@type':'LocalBusiness','@id':base+'/#business',name:'Color C',address:data.address,telephone:data.phone,url:base+'/'}},{'@type':'BreadcrumbList',itemListElement:['Trang chủ','Dịch vụ',item.title].map((name,i)=>({'@type':'ListItem',position:i+1,name,item:base+['/','/dich-vu','/dich-vu/'+slug][i]}))}]};
 return <>
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/>
 <PageHeading title={title} parent={{title:'Dịch vụ',href:'/dich-vu'}}/>
 <article className="wrap ccstory">
 <div>{story&&<p className="cclead">{story.lead}</p>}
 {item.image&&<img src={servicePhoto(item.image)} alt={item.title}/>}
 <p className="preserve-lines">{item.description}</p>
 {story?.sections.map(([h,p])=><section key={h}><h2>{h}</h2><p>{p}</p></section>)}
 {slug==='bien-quang-cao'&&<p>Xem thêm <a href="/du-an/baeby">hộp đèn Baeby</a>, <a href="/du-an/mbv-bank">biển hiệu MBV</a> và <a href="/du-an/didigo">mặt tiền DiDiGo</a>.</p>}</div>
 <aside><h2>Nhận tư vấn từ Color C</h2><p>Gửi ảnh tham khảo, kích thước dự kiến và địa điểm thực hiện để được tư vấn phương án, vật liệu và báo giá.</p><a className="button" href={quoteUrl(item.title)}>Yêu cầu báo giá</a><a href={'tel:'+data.phone.replace(/[^+0-9]/g,'')}>{data.phone}</a><a href="/du-an">Xem dự án thực tế</a></aside>
 </article>
 {related.length>0&&<section className="section work"><div className="wrap"><div className="section-heading"><h2>Dịch vụ liên quan</h2><a className="text-link" href="/dich-vu">Tất cả dịch vụ</a></div><ServiceGrid items={related}/></div></section>}
 </>
}
