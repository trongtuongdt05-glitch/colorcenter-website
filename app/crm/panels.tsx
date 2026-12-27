import {records} from '../../lib/supabase';
import {allRows} from './data';
import {attendancePay,type Attendance,type Employee,type StockMaterial} from './operations-model';
import {currency,dateLabel,orderUrl,type Order} from './model';

export function FinancialPanel({profit,received,spent,due,booked,orders,paid,cutoff}:{profit:number;received:number;spent:number|null;due:number;booked:number;orders:Order[];paid:Map<string,number>;cutoff:string}){
 const values:[string,number|null,string][]=[['Chốt mới',booked,'#6376cd'],['Thực thu',received,'#13846c'],['Chi phí ghi nhận',spent,'#e67b38'],['Lãi dự kiến',spent===null?null:profit,profit<0?'#ec6577':'#70bcad'],['Còn thu',due,'#bf5360']];
 const max=Math.max(1,...values.map(v=>Math.abs(v[1]??0)));
 const late=orders.filter(o=>o.payment_due&&o.payment_due<cutoff&&o.closed_day<=cutoff&&o.amount>(paid.get(o.id)??0)).sort((a,b)=>a.payment_due!.localeCompare(b.payment_due!));
 return <div className="cc-split">
 <section className="cc-flow"><small>CHÊNH LỆCH THU VÀ CHI PHÍ TRONG KỲ</small><h2>{spent===null?'Thiếu dữ liệu chi':currency(received-spent)}</h2>
 {values.map(([label,n,color])=><div className="cc-bar" key={label}><span>{label}</span><i><i style={{width:100*Math.abs(n??0)/max+'%',background:color}}/></i><b>{n===null?'—':currency(n)}</b></div>)}
 <small>Lãi trước thuế của dự án chốt trong kỳ, trừ chi phí ghi nhận đến cuối kỳ. Công nợ tính lũy kế.</small></section>
 <section className="crm-card cc-due"><h2>Quá hạn thu · {late.length}</h2>
 {late.slice(0,4).map(o=><a key={o.id} href={orderUrl(o.id)}><span>{o.title}<small>{dateLabel(o.payment_due!)}</small></span><b>{currency(o.amount-(paid.get(o.id)??0))}</b></a>)}
 {!late.length&&<p>Không có dự án quá hạn có ngày hẹn thu.</p>}
 <a href="/crm?tab=orders&late=1">Xem công nợ quá hạn hôm nay →</a></section></div>
}

export async function StaffSummary({people,today}:{people:Employee[];today:string}){
 const from=today.slice(0,7)+'-01';
 const [rows,entries]=await Promise.all([allRows<Attendance>('crm_daily_shifts',{and:'(work_day.gte.'+from+',work_day.lte.'+today+')'}).catch(()=>null),
 allRows<{employee_id:string;kind:string;amount:number;entry_day:string;id:string}>('crm_employee_wallet_entries',{entry_day:'lte.'+today}).catch(()=>null)]);
 return <details className="crm-card cc-ledger" open><summary><b>Công và quỹ · {dateLabel(from)} – {dateLabel(today)}</b></summary>
 <p>Tiền công từ ca chấm công, chưa gồm phụ cấp. Dư ứng tính lũy kế đến hôm nay.</p>
 {people.map(p=>{
 const shifts=rows?.filter(a=>a.employee_id===p.id);
 const ledger=entries?.filter(e=>e.employee_id===p.id);
 const total=(kind:string,start='')=>ledger?.reduce((s,e)=>s+(e.kind===kind&&e.entry_day>=start?e.amount:0),0)??0;
 return <a className="cc-person" key={p.id} href={'/crm?tab=fund&employee='+p.id}><b>{p.name} ↗</b>
 <span>{shifts?(shifts.reduce((s,a)=>s+a.work_minutes,0)/60).toFixed(2)+' giờ · '+currency(shifts.reduce((s,a)=>s+attendancePay(a).total,0)):'Thiếu dữ liệu công'}</span>
 <span>Dư ứng <b>{ledger?currency(total('advance')-total('spend')-total('return')):'—'}</b></span>
 <span>Chi hộ <b>{ledger?currency(total('personal',from)):'—'}</b></span></a>})}</details>
}

export async function StockSummary({items}:{items:StockMaterial[]}){
 const history=await records<{id:number;label:string;before_qty:number|null;after_qty:number|null;recorded_at:string}>('crm_stock_history?order=id.desc&limit=50').catch(()=>null);
 const low=items.filter(i=>i.stock<=5);
 return <details className="crm-card cc-ledger"><summary><b>Tồn ≤ 5 · {low.length} vật tư</b><span>Lịch sử nhập xuất</span></summary>
 <p>{low.map(i=>i.name+' ('+i.stock+' '+i.unit+')').join(' · ')||'Không có vật tư dưới ngưỡng.'}</p>
 <h3>50 biến động gần nhất</h3>
 {history?.map(h=><article key={h.id}><b>{h.label}</b> · {h.before_qty??0} → {h.after_qty??0} · {new Date(h.recorded_at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</article>)}
 {!history?.length&&<p>{history?'Chưa có biến động kể từ khi bật lịch sử.':'Chưa tải được lịch sử. Kiểm tra crm-phase12.sql.'}</p>}</details>
}
