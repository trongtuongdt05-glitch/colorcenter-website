import {currency,dateLabel,type Order,type Payment} from './model'
export function Trend8({orders,payments,start,end}:{orders:Order[];payments:Payment[];start:string;end:string}){
 const unit=86400000,days=1+(Date.parse(end)-Date.parse(start))/unit
 if(days<=1)return null
 const yearly=days>31
 const bins=Array.from({length:yearly?12:days},(_,i)=>({day:yearly?'T'+(i+1):dateLabel(new Date(Date.parse(start)+i*unit).toISOString()).slice(0,5),sales:0,paid:0}))
 const bucket=(d:string)=>yearly?+d.slice(5,7)-1:(Date.parse(d)-Date.parse(start))/unit
 for(const o of orders)if(o.closed_day>=start&&o.closed_day<=end)bins[bucket(o.closed_day)].sales+=o.amount
 for(const p of payments)if(p.paid_day>=start&&p.paid_day<=end)bins[bucket(p.paid_day)].paid+=p.amount
 const peak=Math.max(0,...bins.flatMap(b=>[b.sales,b.paid]))
 return <section className="crm-card trend8"><div className="crm-toolbar"><h2>{yearly?'Doanh số theo tháng':'Doanh số theo ngày'}</h2><span>Giá trị chốt</span><span>Thực thu</span></div>
 {!peak?<p>Chưa có đơn chốt hoặc khoản thu trong kỳ.</p>:<>
 <small>Mức cao nhất · {currency(peak)}</small>
 <div className="bars8">{bins.map((b,i)=><div key={b.day} tabIndex={0} aria-label={b.day+' · Chốt '+currency(b.sales)+' · Thu '+currency(b.paid)}>
 <i style={{height:b.sales/peak*100+'%'}}/><i style={{height:b.paid/peak*100+'%'}}/><small>{bins.length<=12||i%5===0?b.day:''}</small>
 <output>{b.day}<br/>Chốt {currency(b.sales)}<br/>Thu {currency(b.paid)}</output></div>)}</div>
 <details><summary>Xem bảng số liệu</summary><div className="crm-table"><table><thead><tr><th>Kỳ</th><th>Giá trị chốt</th><th>Thực thu</th></tr></thead><tbody>{bins.map(b=><tr key={b.day}><td data-label="Kỳ">{b.day}</td><td data-label="Chốt">{currency(b.sales)}</td><td data-label="Thu">{currency(b.paid)}</td></tr>)}</tbody></table></div></details></>}
 </section>
}
