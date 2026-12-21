import './signature.css';
const arrow=<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg>;
const icons=['M4 4h5M4 4v5m16-5h-5m5 0v5M4 20h5m-5 0v-5m16 5h-5m5 0v-5M7 12h10m-5-5v10','M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4','M4 5h16v12H4zM8 11l3 3 5-6M8 17v4m8-4v4'];
export function Signature({en,name,about}:{en:boolean;name:string;about:string}){
 const t=(vi:string,uk:string)=>en?uk:vi;
 const rows=en?[
 ['Site survey','We review your goals, measure the storefront and check sightlines from the street.'],
 ['Materials and quotation','Compare materials, review the itemised quote and approve the design before production.'],
 ['Fabrication and installation','We fabricate and install the signage, then review the finished work with you.']
 ]:[
 ['Khảo sát mặt bằng','Color C trao đổi nhu cầu, đo kích thước và xem hướng khách tiếp cận mặt tiền.'],
 ['Chọn vật liệu và duyệt mẫu','Bạn xem phương án thiết kế, so sánh vật liệu và duyệt báo giá từng hạng mục trước khi gia công.'],
 ['Gia công, lắp đặt và bàn giao','Đội thi công lắp đặt theo mẫu đã duyệt, cùng bạn kiểm tra từng hạng mục trước khi bàn giao.']
 ];
 return <section className="cc-signature" id="gioi-thieu" aria-labelledby="sig-title">
 <div className="sig-wrap">
 <div className="sig-top">
 <div className="sig-intro"><span className="sig-tag">{t('Giới thiệu','About us')}</span>
 <h2 id="sig-title">{t('Về','About')} <em>{name}</em></h2><p>{about}</p>
 <a className="sig-company" href="/gioi-thieu">{t('Giới thiệu công ty','Company profile')}{arrow}</a></div>
 <div className="sig-stages"><h3>{t('Từ yêu cầu đến bàn giao','From brief to handover')}</h3>
 {rows.map(([title,body],i)=><details key={title} name="cc-process" open={i===0}>
 <summary><svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true"><path d={icons[i]}/></svg><small>0{i+1}</small>{title}<b aria-hidden="true"/></summary>
 <p>{body}</p></details>)}</div>
 </div>
 <div className="sig-night">
 <div className="sig-image"><img alt={t('Hộp đèn Baeby dưới mái hiên','Baeby lightbox under the awning')} src="/atelier/baeby.webp" loading="lazy" width="900" height="675"/></div>
 <div className="sig-info"><span className="sig-tag">{t('Dịch vụ quảng cáo','Advertising services')}</span>
 <h2>{t('Thiết kế, in ấn và thi công quảng cáo','Design, printing and signage')} <em>{t('tại TP.HCM','in Ho Chi Minh City')}</em></h2>
 <p>{t('Bạn sắp khai trương hay muốn làm mới mặt tiền? Gửi Color C ảnh vị trí lắp đặt để được tư vấn mẫu biển và vật liệu.','Opening a store or updating your storefront? Send a photo for advice on signs and materials.')}</p>
 <div className="sig-links"><a href="/dich-vu/bien-quang-cao">{t('Mẫu biển quảng cáo','Sign options')}{arrow}</a><a href="/du-an">{t('Dự án đã thi công','Our projects')}{arrow}</a></div>
 </div>
 <a className="sig-credit" href="/du-an/baeby">Baeby {arrow}</a>
 </div></div></section>
}
