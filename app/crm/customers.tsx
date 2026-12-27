'use client';
import {useState} from 'react';
import {profiles,orderUrl,dateLabel,currency,type Order} from './model';
export function CustomerTable({orders}:{orders:Order[]}) {
 const [search,setSearch]=useState('');
 const list=profiles(orders);
 const hits=list.filter(p=>[p.key,p.names,...p.jobs.flatMap(o=>[o.phone,o.title,o.address,o.order_code])].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
 return <section className="crm-card cc-ledger">
  <div className="crm-toolbar"><strong>{hits.length} / {list.length} hồ sơ · {orders.length} dự án</strong><a className="button compact" href="/crm/export">Xuất tất cả</a></div>
  <input type="search" aria-label="Tìm khách hàng" placeholder="Tên, số điện thoại, dự án hoặc địa chỉ" value={search} onChange={e=>setSearch(e.target.value)}/>
  <p>Nhóm theo số điện thoại. Mở hồ sơ để xem từng công trình và hạn bảo hành.</p>
  {hits.map(({key,names,total,jobs})=><details key={key}>
    <summary><b>{names}</b><span>{jobs[0].phone||'Thiếu SĐT'} · {jobs.length} dự án</span><strong>{currency(total)}</strong></summary>
    {jobs.map(o=><article key={o.id}><a href={orderUrl(o.id)}>{o.title}</a> · {dateLabel(o.closed_day)} · {currency(o.amount)}
      <div>{[o.customer,o.address,o.source||(o.lead_id?'Website':''),o.status].filter(Boolean).join(' · ')}</div>
      <small>{o.warranty_until?'Bảo hành đến '+dateLabel(o.warranty_until):'Chưa có hạn bảo hành'} · {o.notes}</small>
    </article>)}
  </details>)}
  {!hits.length&&<p>Không có hồ sơ phù hợp.</p>}
 </section>
}
