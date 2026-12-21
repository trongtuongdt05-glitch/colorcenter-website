import fs from 'node:fs';
import {dirname} from 'node:path';
const base='app/(site)/', changes=new Map(),read=f=>fs.readFileSync(f,'utf8');
const backup='.color-seo-backup';
if(!fs.existsSync(base+'page.tsx'))throw Error('Chạy từ thư mục chứa package.json và app/(site)');
if(process.argv.includes('--undo')){
 for(const [file,old,updated] of JSON.parse(read(backup+'/files.json'))){
 if(!fs.existsSync(file)||read(file)!==updated){console.log('Giữ thay đổi mới:',file);continue}
 if(old===null)fs.unlinkSync(file);else fs.writeFileSync(file,old);
 }console.log('Đã khôi phục các tệp chưa chỉnh thêm.');process.exit()
}
const helper=base+'color-seo.tsx';
if(fs.existsSync(helper))throw Error('Đã có color-seo.tsx. Không ghi đè.');
changes.set(helper,read(new URL('./color-seo.tsx',import.meta.url)));
function patch(file,fn){const src=read(file),out=fn(src);if(out===src)throw Error('Cần đối chiếu '+file);changes.set(file,out)}
function sub(s,re,v){if(!re.test(s))throw Error('Mã nguồn khác mẫu, chưa ghi tệp: '+re);return s.replace(re,v)}
const page=x=>base+(x?x+'/':'')+'page.tsx';
const meta=(path,title,desc)=>'export const metadata = ccMeta('+JSON.stringify('/'+path)+','+JSON.stringify(title)+','+JSON.stringify(desc)+');';
patch(page(''),s=>{
 if(/export (const metadata|async function generateMetadata)/.test(s))throw Error('Trang chủ đã có metadata riêng');
 s=sub(s,/<p className="cc-banner-kicker">.*?<\/p>/,'<h1 className="cc-banner-kicker" style={{fontSize:"clamp(13px, 2vw, 17px)",lineHeight:1.4,whiteSpace:"normal",maxWidth:"100%",margin:"0 0 12px",color:"#ffac73",fontWeight:750,letterSpacing:".025em"}}>{t("Color C · Thi công quảng cáo tại TP.HCM","Color C · Signage design & installation")}</h1>');
 s=sub(s,/<h1 className=\{useBrandSlogan/,'<div data-cc-slogan="" style={{fontWeight:800}} className={useBrandSlogan').replace(/(data-cc-slogan[\s\S]*?)<\/h1>/,'$1</div>');
 s=sub(s,/<QuoteBanner /,'<ColorGuide mode="home" data={data} en={en}/>\n    <QuoteBanner ');
 return "import {ColorGuide,ccMeta} from './color-seo';\n"+s+'\n'+meta('','Thi công quảng cáo TP.HCM | Biển hiệu, in ấn – Color C','Color C thiết kế, in ấn và thi công quảng cáo tại TP.HCM. Xem biển hiệu cửa hàng, chữ nổi, hộp đèn và gửi ảnh mặt tiền để được tư vấn, báo giá.')+'\n'
});
patch(base+'home-banner.css',s=>s.replace(/\.cc-banner-copy h1/g,'.cc-banner-copy [data-cc-slogan]'));
patch(page('dich-vu'),s=>{
 s=sub(s,/export const metadata\s*=\s*\{[^}]+\};?/,meta('dich-vu','Thi công quảng cáo Sài Gòn | Thiết kế và in ấn – Color C','Dịch vụ thi công quảng cáo tại Sài Gòn cho cửa hàng, showroom và doanh nghiệp. Xem các hạng mục bảng hiệu, gia công chữ, đèn LED và in ấn.'));
 s=sub(s,/title="Dịch vụ quảng cáo"/,'title="Thi công quảng cáo tại Sài Gòn"');
 return "import {ColorGuide,ccMeta} from '../color-seo';\n"+sub(s,/<QuoteBanner/,'<ColorGuide mode="list" data={data}/>\n    <QuoteBanner')
});
for(const kind of ['dich-vu','du-an'])patch(page(kind+'/[slug]'),s=>{
 const svc=kind==='dich-vu';
 s=sub(s,/return item \? \{title:/,'return item ? '+(svc?"slug === 'bien-quang-cao' ? signMeta : ":"")+'{alternates:{canonical:"https://www.colorcenter.com.vn/'+kind+'/"+encodeURIComponent(slug)},title:');
 if(!svc)return s;
 s=sub(s,/title=\{item.title\}/,`title={slug==='bien-quang-cao'?'Biển quảng cáo tại TP.HCM':item.title}`);
 return "import {ColorGuide,signMeta} from '../../color-seo';\n"+sub(s,/\{related.length > 0/,`{slug==='bien-quang-cao' && <ColorGuide mode="sign" data={data}/>}\n    {related.length > 0`)
});
for(const key of ['du-an','gioi-thieu','lien-he','hosonangluc']){
 const f=page(key);
 if(fs.existsSync(f)&&/export const metadata[^=]*=\s*\{/.test(read(f))&&!read(f).includes('alternates'))patch(f,s=>s.replace(/export const metadata[^=]*=\s*\{/,m=>m+"alternates:{canonical:'https://www.colorcenter.com.vn/"+key+"'},"));
}
const cfg='next.config.ts';
if(fs.existsSync(cfg)&&!read(cfg).includes('redirects')&&/const nextConfig[^=]*=\s*\{/.test(read(cfg)))patch(cfg,s=>s.replace(/const nextConfig[^=]*=\s*\{/,m=>m+`
  async redirects(){return ['in-hiflex','in-decal'].map(slug=>({source:'/san-pham/'+slug,destination:'/dich-vu/in-an',permanent:true}))},
`));else console.warn('Giữ cấu hình chuyển hướng hiện có. Kiểm tra URL /san-pham/ thủ công.');
if(fs.existsSync(backup))throw Error('Đã có bản sao lưu. Giữ lại hoặc chuyển ra ngoài trước khi chạy.');
fs.mkdirSync(backup);
fs.writeFileSync(backup+'/files.json',JSON.stringify([...changes].map(([f,t])=>[f,fs.existsSync(f)?read(f):null,t])));
for(const [f,t] of changes){fs.writeFileSync(f,t);console.log(f)}
