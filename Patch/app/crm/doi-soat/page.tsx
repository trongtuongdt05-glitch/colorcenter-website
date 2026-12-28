import {redirect} from 'next/navigation'
import {currentCrmUser} from '../../../lib/crm-auth'
import {currency,dateLabel} from '../model'
import {review,groups,levels,filter} from './checks'
import '../luong/pay.css'
import './review.css'
export const dynamic='force-dynamic'
export const metadata={title:'Đối soát | Color C',robots:{index:false}}
export default async function Review({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const user=await currentCrmUser()
 if(!user||user.role==='staff')redirect('/crm')
 const q=await searchParams
 function get(k:string){const v=q[k];return typeof v==='string'?v:''}
 const {issues,missing,month,start,end,locked,today}=await review(get('month'))
 const group=get('group'),level=get('level'),term=get('q').slice(0,100)
 const list=filter(issues,group,level,term)
 const params=new URLSearchParams({month,group,level,q:term})
 const base='/crm/doi-soat?month='+month
 return <main className="pay review">
 <nav><a href="/crm">← Tổng quan</a> · <a href={'/crm/luong?month='+month}>Quyết toán lương</a> · <a href={'/crm/tai-chinh?period='+month}>Tài chính</a></nav>
 <h1>Đối soát tháng {month.slice(5)}/{month.slice(0,4)}</h1>
 <p>{dateLabel(start)} – {dateLabel(end)} · Kỳ lương {locked===undefined?'chưa xác định':locked?'đã khóa':'đang mở'}</p>
 {missing.length>0&&<p role="alert">Thiếu dữ liệu · {missing.join(', ')}. Kết quả chưa đầy đủ, tạm ngưng xuất Excel.</p>}
 <div className="checkCards">{levels.map((label,i)=><a key={label} href={base+'&level='+i} data-level={i}>{label}<b>{issues.filter(x=>x.level===i).length}</b></a>)}</div>
 <section><form>
 <input type="month" aria-label="Kỳ" required name="month" max={today.slice(0,7)} defaultValue={month}/>
 <select name="group" aria-label="Nhóm" defaultValue={group}><option value="">Tất cả nhóm</option>{Object.entries(groups).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
 <select name="level" aria-label="Mức" defaultValue={level}><option value="">Mọi mức</option>{levels.map((v,i)=><option key={v} value={i}>{v}</option>)}</select>
 <input name="q" aria-label="Tìm kiếm" maxLength={100} placeholder="Tên, nội dung, mã phiếu" defaultValue={term}/>
 <button>Lọc</button><a href={base}>Bỏ lọc</a>
 {!missing.length&&<a href={'/crm/doi-soat/excel?'+params}>Xuất Excel ↓</a>}</form>
 <h2>{list.length} / {issues.length} mục</h2>
 <p>Ca và phiếu chi tính trong kỳ. Công nợ và quỹ ứng tính đến cuối kỳ. Lương tính cả tháng. Một phiếu có thể có nhiều cảnh báo.</p>
 {!list.length?<p>{missing.length?'Chưa thể kết luận do thiếu dữ liệu.':'Không có mục phù hợp với bộ lọc.'}</p>:<div><table><thead><tr><th>Mức</th><th>Ngày / mốc</th><th>Hồ sơ</th><th>Số tiền hoặc chênh lệch</th><th/></tr></thead><tbody>
 {list.map((r,i)=><tr key={i}><td data-level={r.level}>{levels[r.level]}</td><td>{dateLabel(r.day)}</td><td>{r.name}<small>{groups[r.group]} · {r.title}</small></td><td>{r.amount===null?'—':currency(r.amount)}</td><td><a href={r.href}>Mở →</a></td></tr>)}
 </tbody></table></div>}
 </section>
 <small>Đối chiếu thủ công trước khi sửa. Nhân công nhập tay được so theo mã nhân viên, dự án và ngày. Khoản còn phải trả không đồng nghĩa với sai lệch. Chênh lệch ca bằng chi phí trên phiếu trừ tiền công theo ca.</small></main>
}
