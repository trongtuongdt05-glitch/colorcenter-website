import {allRows} from '../data'
import {vietnamDay} from '../model'
export const kinds={allowance:'Phụ cấp',bonus:'Thưởng',advance:'Ứng lương',pit:'TNCN',deduct:'Khấu trừ khác',pay:'Trả lương',lock:'Khóa kỳ',open:'Mở kỳ'}
export const labels={base:'Lương thường',extra:'Tăng ca',allowance:'Phụ cấp',bonus:'Thưởng',advance:'Ứng lương',pit:'TNCN',deduct:'Khấu trừ khác',paid:'Đã trả sau ứng',due:'Còn trả'}
type Row=Record<keyof typeof labels,number>&{employee:string}
type Event={id:string;employee:string|null;kind:keyof typeof kinds;amount:number;memo:string;seq:number;created_at:string;actor:string}
export function monthOf(value?:string){return value&&/^20\d\d-(0[1-9]|1[012])$/.test(value)?value:vietnamDay(new Date()).slice(0,7)}
export async function loadPay(month:string){
 const period='eq.'+month+'-01'
 const [people,rows,events]=await Promise.all([
 allRows<{id:string;name:string;code:string;archived_at:string|null}>('crm_employees',{select:'id,name,code,archived_at'}),
 allRows<Row>('cc_pay_month',{period,order:'employee.asc'}),
 allRows<Event>('cc_pay_events',{period})])
 events.sort((a,b)=>b.seq-a.seq)
 const locked=events.find(x=>!x.employee)?.kind==='lock'
 const names=new Map(people.map(p=>[p.id,p.code+' · '+p.name]))
 return {people,rows,events,locked,names}
}
