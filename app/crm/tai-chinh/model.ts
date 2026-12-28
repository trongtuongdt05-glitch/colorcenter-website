import {projectAmounts,expenseAmounts,vietnamDay,type Order,type Expense,type Payment} from '../model'
import {sheetTotals,type ExpenseSheet} from '../expense-sheet-model'
export const labels={opening:'Bổ sung số dư ban đầu',overhead:'Chi vận hành đã trả',inflow:'Thu khác ngoài lợi nhuận',outflow:'Chi khác ngoài lợi nhuận',vatOut:'VAT đầu ra bổ sung vào công nợ',vatIn:'VAT vật tư được duyệt khấu trừ',refund:'Hoàn tiền nhân viên chi hộ',tax:'Nộp thuế'}
export type Entry={id:string;day:string;kind:keyof typeof labels;ref:string;note:string;amount:number;project:string|null;sheet:string|null;reversal:string|null}
type StaffEvent={period:string;created_at:string;kind:string;amount:number}
type Return={entry_day:string;amount:number}
export type Data={orders:Order[];payments:Payment[];expenses:Expense[];sheets:ExpenseSheet[];ledger:Entry[];pay:StaffEvent[];returns:Return[]}
export const signed=(e:Entry)=>e.reversal?-e.amount:e.amount
export function report(data:Data,start:string,end:string,rate:number|null){
 const {orders,sheets,expenses,payments,ledger,pay,returns}=data
 const inside=(d:string)=>d>=start&&d<=end
 const cash:{day:string;label:string;amount:number}[]=[]
 let opening=0,unconfirmed=0,overhead=0,extras=0,pit=0,input=0,output=0,vat=0
 function post(day:string,label:string,amount:number){
  if(day<start)opening+=amount
  else if(day<=end&&amount)cash.push({day,label,amount})
 }
 const jobs=new Map(orders.map(o=>[o.id,{o,cost:0,prev:0,paid:0,vat:0,credit:0}]))
 const linked=new Map(sheets.map(s=>[s.id,s]))
 const refunds=new Map<string,number>(),credits=new Map<string,number>()
 function cost(id:string,day:string,n:number){
  const j=jobs.get(id)
  if(!j)throw Error('missing project')
  if(day<=end)j.cost+=n
  if(day<start)j.prev+=n
 }
 for(const p of payments)if(p.paid_day<=end){
  const j=jobs.get(p.order_id)!
  j.paid+=p.amount
  post(p.paid_day,'Thu · '+j.o.title,p.amount)
 }
 for(const s of sheets){
  const t=sheetTotals(s.details),d=s.details,day=s.expense_day
  cost(s.order_id,day,t.spent)
  if(inside(day)){
   vat+=t.vat
   if(!d.payment&&!d.attendanceId)unconfirmed+=t.spent
  }
  if(d.payment?.source==='company'&&!d.attendanceId)post(day,'Quỹ công ty · '+jobs.get(s.order_id)!.o.title,-t.spent)
  for(const a of d.advances)post(a.day,'Ứng chi · '+(a.recipient||'Chưa gắn tên'),-a.amount)
 }
 for(const e of expenses){
  const n=expenseAmounts(e).net
  cost(e.order_id,e.expense_day,n)
  if(inside(e.expense_day))unconfirmed+=n
 }
 for(const r of returns)post(r.entry_day,'Nhân viên hoàn ứng',r.amount)
 for(const e of pay){
  if(e.kind==='pay'||e.kind==='advance')post(vietnamDay(new Date(e.created_at)),e.kind==='pay'?'Trả lương':'Ứng lương',-e.amount)
  if(inside(e.period)){
   if(e.kind==='bonus'||e.kind==='allowance')extras+=e.amount
   if(e.kind==='pit')pit+=e.amount
  }
 }
 for(const e of ledger)if(e.day<=end){
  const n=signed(e),k=e.kind
  if(k==='vatOut'){jobs.get(e.project!)!.vat+=n;if(inside(e.day))output+=n;continue}
  if(k==='vatIn'){
   const j=jobs.get(linked.get(e.sheet!)!.order_id)!
   j.credit+=n
   credits.set(e.sheet!,(credits.get(e.sheet!)??0)+n)
   cost(j.o.id,e.day,-n)
   if(inside(e.day))input+=n
   continue
  }
  if(k==='refund')refunds.set(e.sheet!,(refunds.get(e.sheet!)??0)+n)
  if(k==='overhead'&&inside(e.day))overhead+=n
  if(k==='opening'&&e.day<=start)opening+=n
  else post(e.day,labels[k]+' · '+e.ref+' · '+e.note,(k==='opening'||k==='inflow')?n:-n)
 }
 const projects=Array.from(jobs.values()).filter(j=>j.o.closed_day<=end||j.paid||j.cost||j.vat).map(j=>{
  const {o,paid,cost,vat}=j
  const value=o.closed_day<=end?o.amount:0
  const due=value+vat-paid
  const profit=value?projectAmounts(o,cost).company:-cost
  const previous=o.closed_day<start?projectAmounts(o,j.prev).company:-j.prev
  return {id:o.id,name:o.title,value,paid,cost,vat,due,profit,delta:profit-previous,late:due>0&&!!o.payment_due&&o.payment_due<end}
 }).sort((a,b)=>Number(b.late)-Number(a.late)||b.due-a.due)
 const personal=sheets.filter(s=>s.expense_day<=end&&s.details.payment?.source==='employee').map(s=>({
  id:s.id,name:s.details.payment?.employeeName||'Chưa gắn tên',project:jobs.get(s.order_id)!.o.title,
  amount:sheetTotals(s.details).spent,returned:refunds.get(s.id)??0}))
 const outstanding=personal.reduce((a,p)=>a+p.amount-p.returned,0)
 const profit=projects.reduce((a,j)=>a+j.delta,0)-overhead-extras
 const tax=rate===null?null:Math.round(Math.max(0,profit)*rate/100)
 const income=cash.reduce((a,c)=>a+Math.max(0,c.amount),0)
 const spent=cash.reduce((a,c)=>a-Math.min(0,c.amount),0)
 const due=projects.reduce((a,p)=>a+Math.max(0,p.due),0)
 const surplus=projects.reduce((a,p)=>a-Math.min(0,p.due),0)
 const summary={'Đầu kỳ':opening,'Thu trong kỳ':income,'Chi trong kỳ':spent,'Cuối kỳ':opening+income-spent,'Phải thu':due,'Khách trả dư / trả trước':surplus,'Còn hoàn chi hộ':outstanding,'Chi phí thiếu nguồn':unconfirmed,'Chi vận hành':overhead,'Thưởng và phụ cấp':extras,'Lãi quản trị trước dự phòng':profit,'Dự phòng TNDN':tax,'Sau dự phòng':tax===null?null:profit-tax,'VAT đầu ra đã nhập':output,'VAT vật tư trên phiếu':vat,'VAT được duyệt':input,'Chênh lệch VAT kỳ này':output-input,'TNCN trên sổ lương':pit}
 return {summary,personal,credits,projects,cash:cash.sort((a,b)=>b.day.localeCompare(a.day)),entries:ledger.filter(e=>inside(e.day)).sort((a,b)=>b.day.localeCompare(a.day))}
}
