'use client';
import {useFormStatus} from 'react-dom';
import {useState} from 'react';
import {shiftParts} from './operations-model';

const pad=(n:number)=>String(n).padStart(2,'0');
const options=(n:number)=>Array.from({length:n},(_,i)=><option key={i}>{pad(i)}</option>);
function Clock({label,name,value,set}:{label:string;name:string;value:string;set:(v:string)=>void}){
 return <div className="cc-clock"><span>{label}</span><div>
  <select aria-label={label+' • giờ'} value={value.slice(0,2)} onChange={e=>set(e.target.value+value.slice(2))}>{options(24)}</select>
  <b>:</b><select aria-label={label+' • phút'} value={value.slice(3)} onChange={e=>set(value.slice(0,3)+e.target.value)}>{options(60)}</select>
 </div><input type="hidden" name={name} value={value}/></div>
}
export function ShiftPicker({start,finish,rest,extra,end}:{start:string;finish:string;rest:number;extra:string;end:string}){
 const {pending}=useFormStatus();
 const [a,A]=useState(start),[b,B]=useState(finish),[c,C]=useState(extra),[d,D]=useState(end),[pause,P]=useState(rest);
 const parts=shiftParts(a,b,pause,c,d);
 const duration=(m:number)=>Math.floor(m/60)+' giờ'+(m%60?' '+m%60+' phút':'');
 return <div className="cc-picker">
   <div className="cc-pair"><Clock name="start_time" label="Vào ca" value={a} set={A}/><Clock name="shift_finish" label="Tan ca" value={b} set={B}/></div>
   <label className="cc-rest">Nghỉ trong ca<select name="rest" value={pause} onChange={e=>P(+e.target.value)}>
   {[...new Set([0,15,30,45,60,75,90,105,120,150,180,pause])].sort((x,y)=>x-y).map(v=><option key={v} value={v}>{v?v+' phút':'Không nghỉ'}</option>)}</select></label>
   <button type="button" aria-pressed={!!c} className="cc-toggle" onClick={()=>{C(c?'':b);D(c?'':pad((+b.slice(0,2)+1)%24)+b.slice(2))}}>{c?'− Bỏ tăng ca':'+ Thêm tăng ca'}</button>
   {c&&<div className="cc-pair"><Clock label="Bắt đầu tăng ca" name="extra_start" value={c} set={C}/><Clock label="Hết tăng ca" name="extra_end" value={d} set={D}/></div>}
   {parts?<div className="cc-preview">Ca chính · {duration(parts.normal)} {c&&' / Tăng ca chọn thêm · '+duration(parts.extra)}
   <small>Công quy đổi riêng ca (trước cộng dồn ngày): {new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3}).format(Math.min(parts.normal,480)/480)} công.</small>
   <small>Sau 8 giờ thường trong ngày, phần vượt tự chuyển sang tăng ca. Khoảng nghỉ giữa hai khung giờ không tính lương.</small></div>
   :<p role="alert" className="crm-alert">Kiểm tra giờ nghỉ và thứ tự các mốc giờ. Tổng thời gian từ lúc vào đến khi kết thúc phải dưới 24 giờ.</p>}
   <button disabled={!parts||pending} className="button" type="submit">{pending?'Đang lưu…':'Lưu chấm công'}</button>
 </div>
}
