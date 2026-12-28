import {servicePhoto} from './service-images';
import './solutions.css';
const arrow=<svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" stroke="currentColor" fill="none" strokeWidth="2"><path d="M3 17 17 3M4 3h13v13"/></svg>;
type Entry={slug:string;title:string;description:string;image:string};
export function Solutions({items,en=false,home=false}:{items:Entry[];en?:boolean;home?:boolean}){
 const t=(vi:string,eng:string)=>en?eng:vi;
 return <section className="ccwork" id={home?'dich-vu':undefined} aria-labelledby="ccwork-title">
 <input type="checkbox" className="ccstop" id="ccmotion" aria-label={t('Tạm dừng hiệu ứng','Pause motion')}/>
 <div className="ccmachine" aria-hidden="true"/>
 <div className="ccinside">
 <header><div><small><i/>{t('DỊCH VỤ COLOR C','COLOR C SERVICES')}</small>
 <h2 id="ccwork-title">{t('Giải pháp','Advertising')} <em>{t('quảng cáo','solutions')}</em></h2>
 </div>
 <svg className="hoist" aria-hidden="true" viewBox="0 0 300 130" fill="none" stroke="currentColor">
 <path d="M0 20H300M0 12H300M20 0V130M280 0V130M0 112H300" opacity=".3" strokeDasharray="4 4"/>
 <path d="M20 19L40 4L60 19L80 4L100 19L120 4L140 19L160 4L180 19L200 4L220 19L240 4L260 19L280 4M20 4H280V19H20Z"/>
 <g className="cclift"><path d="M144 -30V30L65 58M156 -30V30L235 58M144 30H156"/><rect x="141" y="23" width="18" height="12" rx="2" fill="currentColor"/>
 <rect x="48" y="58" width="204" height="49" rx="4" fill="#201f22"/><rect x="52" y="62" width="196" height="41" rx="2" opacity=".55"/>
 <text x="150" y="94" textAnchor="middle" fontFamily="Arial,sans-serif" fontSize="32" fontWeight="900" letterSpacing="3" className="cctube">COLOR C</text></g></svg>
 <div className="ccopts">{home&&<a href="/dich-vu">{t('Tất cả dịch vụ','All services')} {arrow}</a>}<label htmlFor="ccmotion" title={t('Dừng hoặc chạy hiệu ứng','Toggle motion')}><b/><b/></label></div></header>
 <div className="ccrack">{items.map((v,i)=><a className="ccpanel" key={v.slug} href={'/dich-vu/'+v.slug}>
 <div className="ccpicture">{v.image&&<img loading="lazy" decoding="async" alt={v.title.trim() || t('Dịch vụ Color C','Color C services')} src={servicePhoto(v.image)}/>}<small>{String(i+1).padStart(2,'0')}</small></div>
 <div className="cclabel"><h3>{v.title}</h3><p>{v.description}</p><span aria-hidden="true">{arrow}</span></div>
 </a>)}</div>
 {!items.length&&<a href="/lien-he">{t('Liên hệ tư vấn','Contact us')}</a>}
 </div></section>
}
