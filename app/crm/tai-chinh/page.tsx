import {Workspace8} from '../workspace8'
import {redirect} from 'next/navigation'
import {currentCrmUser} from '../../../lib/crm-auth'
import {load,period} from './data'
import {tables} from './tables'
import {currency,dateLabel,orderUrl,vietnamDay} from '../model'
import {sheetTotals} from '../expense-sheet-model'
import {EntryForm} from './entry'
import {save} from './actions'
import '../luong/pay.css'
import './finance.css'
export const dynamic='force-dynamic'
export const metadata={title:'Tài chính | Color C',robots:{index:false}}
export default async function Finance({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
 const user=await currentCrmUser()
 if(!user||user.role==='staff')redirect('/crm')
 const q=await searchParams,{key,start,end}=period(q.period)
 const r=await load(key).catch(()=>null)
 if(!r)return <div className="c8frame"><Workspace8 role={user.role} name={user.name} active="finance"/><main className="pay"><a href="/crm">← CRM</a><p>Chưa tải đủ dữ liệu. Kiểm tra hai migration lương, tài chính và quyền đọc dữ liệu CRM.</p></main></div>
 const names=new Map(r.orders.map(o=>[o.id,o.title]))
 const reversed=new Set(r.entries.map(e=>e.reversal))
 const today=vietnamDay(new Date())
 return <div className="c8frame"><Workspace8 role={user.role} name={user.name} active="finance"/><main className="pay finance">
 <h1>Tài chính công ty</h1>
 <form><input type="month" aria-label="Tháng" name="period" defaultValue={key.length===7?key:key+'-01'} required/><button>Xem tháng</button><a href={'?period='+key.slice(0,4)}>Cả năm {key.slice(0,4)}</a><a href={'/crm/tai-chinh/excel?period='+key}>Xuất Excel ↓</a></form>
 <p>{dateLabel(start)} – {dateLabel(end)} · Báo cáo quản trị, đơn vị đồng</p>
 {q.failed&&<p role="alert">Chưa ghi được. Kiểm tra mã trùng, ngày phiếu, số tiền còn lại và lịch sử.</p>}
 {q.saved&&<p role="status">Đã ghi sổ.</p>}
 <div className="figures">{Object.entries(r.summary).map(([k,v])=><div key={k}>{k}<strong className={v!==null&&v<0?'neg':''}>{v===null?'Chưa cấu hình':currency(v)}</strong></div>)}</div>
 <details><summary>Cách tính và giới hạn dữ liệu</summary>
 <p>Lãi kỳ là thay đổi lãi lũy kế theo giá trị chốt trước VAT, trừ chi phí sau VAT được duyệt và hoa hồng dự kiến, rồi trừ chi vận hành, thưởng và phụ cấp. Dự phòng trên phần lãi dương theo tỷ lệ nội bộ {r.rate===null?'chưa đặt':r.rate+'%'}. Không dùng để khai thuế.</p>
 <p>Thu chi theo nguồn quỹ công ty, ứng và hoàn ứng, hoàn chi hộ và ngày ghi sổ trả lương. Chi phí thiếu nguồn chưa trừ quỹ. Chênh lệch VAT chỉ gồm dữ liệu nhập trong kỳ. Công nợ tại đây gồm VAT bổ sung, màn hình dự án cũ vẫn theo giá trị chốt.</p></details>
 {user.owner&&start<=today&&<section><details><summary>＋ Ghi sổ và đối chiếu VAT</summary>
 <p>Chỉ bổ sung số dư gốc một lần cho phần thiếu trong lịch sử. Chỉ nhập VAT đầu ra nếu giá chốt chưa gồm VAT. Không nhập lại chi phí đã có trên phiếu hoặc bảng lương.</p>
 <EntryForm key={key+String(q.saved)} period={key} start={start} end={end} id={crypto.randomUUID()} projects={r.orders.map(o=>[o.id,o.title+' · '+o.id.slice(0,8)])}
 refunds={r.personal.filter(p=>p.amount>p.returned).map(p=>[p.id,p.name+' · '+p.project+' · '+currency(p.amount-p.returned)+' · '+p.id.slice(0,8)])}
 vat={r.sheets.flatMap<[string,string]>(s=>{const left=sheetTotals(s.details).vat-(r.credits.get(s.id)??0);return left>0&&s.expense_day<=end?[[s.id,dateLabel(s.expense_day)+' · '+names.get(s.order_id)+' · '+currency(left)+' · '+s.id.slice(0,8)]]:[]})}/>
 </details></section>}
 {tables(r).map(({name,rows},i)=><section key={name}><details open={i===0}><summary>{name} · {rows.length-1}</summary>
 <div className="scroll"><table><thead><tr>{rows[0].slice(0,(i===0||i===3)?-1:undefined).map(c=><th key={c}>{c}</th>)}</tr></thead>
 <tbody>{rows.slice(1).map((row,n)=><tr key={n}>{row.slice(0,(i===0||i===3)?-1:undefined).map((v,j)=><td key={j}>{i===0&&j===0?<a href={orderUrl(r.projects[n].id)}>{v}</a>:typeof v==='number'?currency(v):v}</td>)}</tr>)}</tbody></table></div>
 {i===3&&user.owner&&<details><summary>Đảo bút toán nhập sai</summary><p>Ghi số âm vào ngày gốc, giữ lịch sử. Báo cáo cũ sẽ thay đổi.</p>
 {r.entries.filter(e=>!e.reversal&&!reversed.has(e.id)).map(e=><form key={e.id} action={save}><input type="hidden" name="id" value={crypto.randomUUID()}/><input type="hidden" name="period" value={key}/><input type="hidden" name="reverse" value={e.id}/>{e.ref} · {e.note} · {currency(e.amount)}<input required name="note" maxLength={250} placeholder="Lý do"/><label><input type="checkbox" required name="agree"/> Xác nhận</label><button>Đảo</button></form>)}</details>}
 </details></section>)}
 </main></div>
}