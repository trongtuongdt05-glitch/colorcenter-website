import {allRows} from '../data'
import {vietnamDay} from '../model'
import {report,type Data} from './model'
import {planningTaxRate} from '../workspace-tax'
export function period(value?:string){
 const today=vietnamDay(new Date())
 const key=value&&/^20\d\d(-(?:0[1-9]|1[012]))?$/.test(value)?value:today.slice(0,7)
 const month=key.length===7
 const start=month?key+'-01':key+'-01-01'
 const last=month?new Date(Date.UTC(+key.slice(0,4),+key.slice(5),0)).toISOString().slice(0,10):key+'-12-31'
 return {key,start,end:today>=start&&today<last?today:last}
}
export async function load(key:string){
 const {start,end}=period(key)
 const [orders,payments,expenses,sheets,ledger,pay,returns]=await Promise.all([
 allRows<Data['orders'][number]>('crm_orders',{select:'id,title,closed_day,amount,commission_pct,payment_due'}),
 allRows<Data['payments'][number]>('crm_payments',{paid_day:'lte.'+end}),
 allRows<Data['expenses'][number]>('crm_expenses',{expense_day:'lte.'+end}),
 allRows<Data['sheets'][number]>('crm_expense_sheets'),
 allRows<Data['ledger'][number]>('cc_finance',{day:'lte.'+end}),
 allRows<Data['pay'][number]>('cc_pay_events',{select:'id,period,created_at,kind,amount'}),
 allRows<Data['returns'][number]>('crm_employee_cash_returns',{select:'id,entry_day,amount',entry_day:'lte.'+end})])
 const rate=planningTaxRate()
 return {...report({orders,payments,expenses,sheets,ledger,pay,returns},start,end,rate),rate,orders,sheets}
}
