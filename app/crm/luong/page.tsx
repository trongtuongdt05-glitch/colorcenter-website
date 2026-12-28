import {Workspace8} from '../workspace8'
import {audit} from './audit'
export const dynamic = "force-dynamic";
import {currentCrmUser} from '../../../lib/crm-auth'
import {redirect} from 'next/navigation'
import {loadPay,monthOf,labels,kinds} from './data'
import {recordPay} from './actions'
import {currency} from '../model'
import './pay.css'
export const metadata={title:'Quyết toán lương | Color C',robots:{index:false}}
export default async function Payroll({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
 const user=await currentCrmUser()
 if(!user||user.role==='staff')redirect('/crm')
 const q=await searchParams,month=monthOf(q.month)
 const data=await loadPay(month).catch(()=>null)
 if(!data)return <div className="c8frame"><Workspace8 role={user.role} name={user.name} active="payroll"/><main className="pay"><a href="/crm/cham-cong">← Chấm công</a><p>Không tải được kỳ lương. Kiểm tra kết nối, crm_daily_shifts và colorc-pay.sql.</p></main></div>
 const {people,rows,names,events,locked}=data
 const keys=Object.keys(labels) as (keyof typeof labels)[]
 const total=(key:keyof typeof labels)=>rows.reduce((s,r)=>s+r[key],0)
 const selected=rows.find(r=>r.employee===q.person)
 const check=await audit(month).catch(()=>null)
 const settled=!!check&&!check.issues.length&&rows.length>0&&rows.every(r=>r.due===0)
 function fields(){return <><input type="hidden" name="month" value={month}/><input type="hidden" name="id" value={crypto.randomUUID()}/><input name="memo" required maxLength={250} placeholder="Lý do hoặc mã chứng từ" aria-label="Lý do hoặc mã chứng từ"/><label><input type="checkbox" name="confirm" required/> Xác nhận</label></>}
 return <div className="c8frame"><Workspace8 role={user.role} name={user.name} active="payroll"/><main className="pay">
 <h1>Quyết toán lương · {month.split('-').reverse().join('/')}</h1>
 <form><input type="month" name="month" defaultValue={month} required/><button>Xem kỳ</button><a href={'/crm/luong/excel?month='+month}>Xuất Excel</a><strong>{locked?'Đã khóa':'Đang mở'}</strong></form>
 {q.failed&&<p role="alert">Chưa ghi được. Kiểm tra số dư, trạng thái kỳ và lịch sử trước khi thử lại.</p>}
 {q.saved&&<p role="status">Đã ghi nhận.</p>}
 <section><h2>Còn trả {currency(total('due'))}</h2>Đã ứng {currency(total('advance'))} · Đã trả sau ứng {currency(total('paid'))}
 <p>Chọn tên để in phiếu lương. Khoản âm cần đối soát trước khi khóa.</p>
 <div><table><thead><tr><th>Nhân viên</th>{keys.map(k=><th key={k}>{labels[k]}</th>)}</tr></thead><tbody>
 {rows.map(r=><tr key={r.employee}><td><a href={'?month='+month+'&person='+r.employee+'#slip'}>{names.get(r.employee)}</a></td>{keys.map(k=><td key={k}>{currency(r[k])}</td>)}</tr>)}
 </tbody></table></div>{!rows.length&&<p>Chưa có ca hoặc điều chỉnh trong tháng.</p>}</section>
 <section><details open={!check||check.issues.length>0}><summary>Đối soát nhân công · {check?check.count+' ca · '+check.issues.length+' sai lệch':'Chưa tải đủ dữ liệu'}</summary>
 {!check?<p role="alert">Kiểm tra quyền đọc ca và phiếu chi trước khi khóa.</p>:check.issues.length?<div><table><thead><tr><th>Ngày</th><th>Nhân viên</th><th>Vấn đề</th><th>Theo ca</th><th>Trên phiếu</th></tr></thead>
 <tbody>{check.issues.map((x,i)=><tr key={i}><td><a href={'/crm/cham-cong/'+x.day}>{x.day.split('-').reverse().join('/')}</a></td><td>{names.get(x.employee)??'—'}</td><td>{x.reason}</td><td>{currency(x.expected)}</td><td>{currency(x.actual)}</td></tr>)}</tbody></table></div>:<p>Đã đối chiếu ngày, dự án và tổng chi phí phiếu tự động. Kiểm tra riêng các phiếu nhân công nhập tay.</p>}</details></section>
 {selected&&<section id="slip"><h2>Color C · Phiếu lương {month}</h2><strong>{names.get(selected.employee)}</strong> · {locked?'Đã khóa':'Tạm tính'}
 {keys.map(k=><p key={k}>{labels[k]} <b>{currency(selected[k])}</b></p>)}<p>Thực nhận cả kỳ <b>{currency(selected.due+selected.paid+selected.advance)}</b></p><a href={'?month='+month}>Đóng phiếu</a> · Ctrl+P để in</section>}
 {user.owner&&!locked&&<section><h2>Ghi nhận từng đợt</h2><p>Nhập TNCN theo bảng đã duyệt. Ứng lương tách riêng với ứng vật tư. Chỉ ghi nhận khoản đã giao dịch, ứng dụng không chuyển tiền.</p>
 <form action={recordPay}><select name="employee" required defaultValue={selected?.employee??''}><option value="">Chọn nhân viên</option>{people.filter(p=>!p.archived_at||rows.some(r=>r.employee===p.id)).map(p=><option key={p.id} value={p.id}>{names.get(p.id)}</option>)}</select>
 <select name="kind" defaultValue="pay">{Object.entries(kinds).slice(0,6).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
 <input type="number" required min="1" max="1000000000000" name="amount" placeholder="Số tiền (đ)"/>{fields()}<button>Ghi sổ</button></form></section>}
 {user.owner&&<section><h2>{locked?'Mở lại kỳ':'Khóa kỳ lương'}</h2><p>Khóa kỳ sẽ chặn thay đổi ca làm và sổ lương tháng này. Chỉ khóa khi không còn sai lệch và mỗi nhân viên có số dư bằng 0.</p>
 <form action={recordPay}><input type="hidden" name="amount" value="0"/>{fields()}<button disabled={!locked&&!settled} name="kind" value={locked?'open':'lock'}>{locked?'Mở khóa':'Khóa kỳ'}</button></form></section>}
 <section><h2>Lịch sử kỳ lương</h2>{events.map(e=><p key={e.id}>{new Date(e.created_at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})} · {e.employee&&names.get(e.employee)} · {kinds[e.kind]} · {currency(e.amount)} · {e.memo}</p>)}</section>
 </main></div>
}