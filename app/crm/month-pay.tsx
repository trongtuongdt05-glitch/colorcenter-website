'use client';
import {currency} from './model';
import {payrollCsv,type PayrollSummary} from './payroll-export';
export function MonthPay({month,items,id,set}:{id:string;set:(v:string)=>void;month:string;items:PayrollSummary[]}){
 const list=items.filter(x=>!id||x.id===id);
 const sum=(k:'count'|'minutes'|'extra'|'basePay'|'extraPay')=>list.reduce((s,x)=>s+x[k],0);
 const duration=(n:number)=>Math.floor(n/60)+' giờ'+(n%60?' '+n%60+' phút':'');
 function download(){
 const url=URL.createObjectURL(new Blob([payrollCsv(list,month)],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='ColorC-Luong-'+month.replace('/','-')+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <section className="crm-card cc-pay">
  <div className="crm-toolbar"><h2>Công và lương · {month}</h2>
  <select aria-label="Xem lương nhân viên" value={id} onChange={e=>set(e.target.value)}>
  {items.length!==1&&<option value="">Tất cả nhân viên</option>}
  {items.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</select><button type="button" className="button compact outline" disabled={!list.length} onClick={download}>Xuất CSV bảng công</button></div>
  <div className="cc-pay-grid">
  <div>Số ca<b>{sum('count')}</b><small>{new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3}).format(sum('minutes')/480)} công quy đổi</small></div>
  <div>Tổng giờ thực làm<b>{duration(sum('minutes')+sum('extra'))}</b></div>
  <div>Giờ thường<b>{duration(sum('minutes'))}</b><small>{currency(sum('basePay'))}</small></div>
  <div>Tăng ca<b>{duration(sum('extra'))}</b><small>{currency(sum('extraPay'))}</small></div>
  <div>Lương theo ca<b>{currency(sum('basePay')+sum('extraPay'))}</b><small>Chưa tính phụ cấp, khấu trừ</small></div>
  </div>
 </section>
}
