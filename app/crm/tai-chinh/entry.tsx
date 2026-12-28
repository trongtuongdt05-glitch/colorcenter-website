'use client'
import {useState} from 'react'
import {labels} from './model'
import {save} from './actions'
type Options=[string,string][]
export function EntryForm({period,start,end,id,projects,refunds,vat}:{period:string;start:string;end:string;id:string;projects:Options;refunds:Options;vat:Options}){
 const [kind,set]=useState('overhead')
 const options=kind==='vatOut'?projects:kind==='refund'?refunds:kind==='vatIn'?vat:null
 return <form action={save}>
 <input type="hidden" name="id" value={id}/><input type="hidden" name="period" value={period}/>
 <label>Loại nghiệp vụ<select name="kind" value={kind} onChange={e=>set(e.target.value)}>{Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 <label>Ngày ghi nhận<input required type="date" name="day" min={start} max={end} defaultValue={end}/></label>
 {options&&<label>Liên kết<select key={kind} name={kind==='vatOut'?'project':kind} required><option value="">Chọn {kind==='vatOut'?'dự án':'phiếu chi'}</option>{options.map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>}
 <label>Số chứng từ<input name="ref" maxLength={80} required/></label>
 <label>Số tiền (đ)<input name="amount" type="number" min="1" max="1000000000000" required/></label>
 <label>Nội dung<input name="note" maxLength={250} required/></label>
 <label><input type="checkbox" name="agree" required/> Đã đối chiếu</label><button>Ghi sổ</button>
 </form>
}
