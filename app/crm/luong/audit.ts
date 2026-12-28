import {allRows} from '../data'
import {attendancePay,type Attendance} from '../operations-model'
import {sheetTotals,type ExpenseSheet} from '../expense-sheet-model'
export function reconcile(shifts:Attendance[],sheets:ExpenseSheet[]){
 const index=new Map<string,ExpenseSheet[]>()
 for(const s of sheets){
  const id=s.details.attendanceId
  if(id)index.set(id,[...(index.get(id)??[]),s])
 }
 const issues:{id:string;day:string;employee:string;reason:string;expected:number;actual:number}[]=[]
 for(const s of shifts){
  const linked=index.get(s.id)??[]
  index.delete(s.id)
  const expected=attendancePay(s).total
  const actual=linked.reduce((n,x)=>n+sheetTotals(x.details).spent,0)
  const reason=!linked.length?'Thiếu phiếu':linked.length>1?'Trùng phiếu':linked[0].order_id!==s.order_id?'Sai công trình':linked[0].expense_day!==s.work_day?'Sai ngày':expected!==actual?'Lệch chi phí':''
  if(reason)issues.push({id:s.id,employee:s.employee_id,day:s.work_day,reason,expected,actual})
 }
 for(const [id,list] of index)for(const item of list)issues.push({id,day:item.expense_day,employee:'',reason:'Không có ca tương ứng trong kỳ',expected:0,actual:sheetTotals(item.details).spent})
 return issues
}
export async function audit(month:string){
 const [y,m]=month.split('-').map(Number)
 const end=new Date(Date.UTC(y,m,1)).toISOString().substring(0,10)
 const range=(key:string)=>'('+key+'.gte.'+month+'-01,'+key+'.lt.'+end+')'
 const [shifts,sheets]=await Promise.all([
 allRows<Attendance>('crm_daily_shifts',{and:range('work_day')}),
 allRows<ExpenseSheet>('crm_expense_sheets',{and:range('expense_day'),'details->>attendanceId':'not.is.null'})])
 return {count:shifts.length,issues:reconcile(shifts,sheets)}
}
