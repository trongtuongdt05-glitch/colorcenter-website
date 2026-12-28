import {allRows} from '../data'
import {monthOf,loadPay} from '../luong/data'
import {reconcile} from '../luong/audit'
import {load,period} from '../tai-chinh/data'
import {sheetTotals} from '../expense-sheet-model'
import {orderUrl,vietnamDay,expenseAmounts,type Expense} from '../model'
import type {Attendance,Employee} from '../operations-model'
export const groups={time:'Ca làm',fund:'Tạm ứng',cost:'Chi phí',debt:'Công nợ',salary:'Lương'}
export type Group=keyof typeof groups
export type Issue={group:Group;level:0|1|2;title:string;name:string;day:string;amount:number|null;href:string;ref:string}
export const levels=['Sai lệch','Cần kiểm tra','Cần theo dõi']
export function overlaps(rows:Attendance[],start:string){
 const result:Attendance[]=[]
 const endByPerson=new Map<string,number>()
 for(const r of [...rows].sort((a,b)=>(a.work_day+a.start_time).localeCompare(b.work_day+b.start_time))){
  const t=Date.parse(r.work_day+'T'+r.start_time+'Z')
  const end=Date.parse(r.work_day+'T'+r.end_time+'Z')+(r.end_time<r.start_time?86400000:0)
  const last=endByPerson.get(r.employee_id)??0
  if(last>t&&r.work_day>=start)result.push(r)
  endByPerson.set(r.employee_id,Math.max(last,end))
 }
 return result
}
type Wallet={employee_id:string;kind:string;amount:number}
export function balances(rows:Wallet[]){
 const result=new Map<string,number>()
 for(const e of rows){
  const sign=e.kind==='advance'?1:['return','spend'].includes(e.kind)?-1:0
  result.set(e.employee_id,(result.get(e.employee_id)??0)+sign*e.amount)
 }
 return result
}
export async function review(value?:string){
 const month=monthOf(value),{start,end}=period(month)
 const prev=new Date(Date.parse(start)-86400000).toISOString().slice(0,10)
 const [finance,payroll,shifts,wallet,staff,legacy]=await Promise.all([
 load(month).catch(()=>null),loadPay(month).catch(()=>null),
 allRows<Attendance>('crm_daily_shifts',{and:'(work_day.gte.'+prev+',work_day.lte.'+end+')'}).catch(()=>null),
 allRows<Wallet>('crm_employee_wallet_entries',{entry_day:'lte.'+end}).catch(()=>null),
 allRows<Employee>('crm_employees',{select:'id,name,code'}).catch(()=>null),
 allRows<Expense>('crm_expenses',{and:'(expense_day.gte.'+start+',expense_day.lte.'+end+')'}).catch(()=>null)])
 const missing=['Tài chính, công nợ và phiếu chi','Lương','Ca làm','Sổ quỹ nhân viên','Danh sách nhân viên','Chi phí cũ'].filter((_,i)=>![finance,payroll,shifts,wallet,staff,legacy][i])
 const names=new Map(staff?.map(e=>[e.id,e.code+' · '+e.name]))
 const issues:Issue[]=[]
 function add(group:Group,level:Issue['level'],title:string,name:string,day:string,amount:number|null,href:string,ref:string){
  issues.push({group,level,title,name,day,amount,href,ref})
 }
 if(wallet)for(const [id,n] of balances(wallet))if(n)
  add('fund',n<0?0:2,n<0?'Âm quỹ ứng':'Còn giữ tạm ứng',names.get(id)??id,end,n,'/crm?tab=fund&employee='+id,id)
 if(payroll)for(const p of payroll.rows)if(p.due)
  add('salary',p.due<0||payroll.locked?0:2,p.due<0?'Lương trả dư':payroll.locked?'Kỳ đã khóa còn dư':'Lương còn trả',payroll.names.get(p.employee)??p.employee,month+'-01',p.due,'/crm/luong?month='+month+'&person='+p.employee+'#slip',p.employee)
 const shiftLink=(day:string)=>'/crm/cham-cong/'+day
 if(shifts)for(const s of overlaps(shifts,start))
  add('time',0,'Trùng khung giờ · '+s.start_time.slice(0,5),names.get(s.employee_id)??s.employee_id,s.work_day,null,shiftLink(s.work_day),s.id)
 const sheetLink=(id:string)=>'/crm?tab=expenses&sheet='+id+'#phieu-chi'
 const projects=new Map(finance?.orders.map(o=>[o.id,o]))
 for(const e of legacy??[])add('cost',1,'Chi phí cũ chưa rõ nguồn',projects.get(e.order_id)?.title??e.order_id,e.expense_day,expenseAmounts(e).net,'/crm?tab=expenses&project='+e.order_id,e.id)
 if(finance){
  const sheets=finance.sheets.filter(s=>s.expense_day>=start&&s.expense_day<=end)
  const current=shifts?.filter(s=>s.work_day>=start)
  if(current)for(const x of reconcile(current,sheets))
   add('time',0,x.reason,names.get(x.employee)??'Phiếu chấm công',x.day,x.actual-x.expected,shiftLink(x.day),x.id)
  const worked=new Set(current?.map(s=>[s.employee_id,s.order_id,s.work_day].join('/')))
  for(const s of finance.sheets){
   const name=projects.get(s.order_id)?.title??s.order_id
   for(const a of s.details.advances)if(!a.employeeId&&a.day>=start&&a.day<=end)
    add('fund',1,'Tạm ứng chưa gắn hồ sơ',a.recipient||name,a.day,a.amount,sheetLink(s.id),s.id)
   if(s.expense_day<start||s.expense_day>end||s.details.attendanceId)continue
   const total=sheetTotals(s.details).spent
   if(!s.details.payment&&total)add('cost',1,'Chưa chọn nguồn chi',name,s.expense_day,total,sheetLink(s.id),s.id)
   if(s.details.payment?.amount!=null&&total!==s.details.payment.amount)add('cost',0,'Nguồn thanh toán lệch tổng phiếu',name,s.expense_day,s.details.payment.amount-total,sheetLink(s.id),s.id)
   for(const l of s.details.labor)if(l.employeeId&&worked.has([l.employeeId,s.order_id,l.workDay||s.expense_day].join('/')))
    add('cost',1,'Nhân công nhập tay cùng ngày có ca',name+' · '+l.name,l.workDay||s.expense_day,null,sheetLink(s.id),s.id)
  }
  for(const j of finance.projects)if(j.late||j.due<0)
   add('debt',j.late?1:2,j.late?'Quá hạn thu':'Thu dư hoặc trả trước',j.name,j.late?projects.get(j.id)?.payment_due||end:end,j.due,orderUrl(j.id),j.id)
  for(const p of finance.personal)if(p.amount!==p.returned)
   add('debt',p.amount<p.returned?0:2,p.amount<p.returned?'Hoàn chi hộ vượt phiếu':'Còn hoàn chi hộ',p.name+' · '+p.project,end,p.amount-p.returned,sheetLink(p.id),p.id)
 }
 issues.sort((a,b)=>a.level-b.level||a.day.localeCompare(b.day))
 return {issues,missing,month,start,end,locked:payroll?.locked,today:vietnamDay(new Date())}
}
export function filter(rows:Issue[],g?:string,l?:string,q=''){
 const term=q.trim().toLowerCase()
 return rows.filter(r=>(!g||r.group===g)&&(!l||String(r.level)===l)&&[r.name,r.title,r.ref].some(v=>v.toLowerCase().includes(term)))
}
