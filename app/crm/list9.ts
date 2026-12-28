import {projectAmounts,installationCovers,type Order} from './model'
const fold=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').trim()
export const scopes=[['all','Tất cả'],['late','Quá hạn thu'],['due','Còn phải thu'],['paid','Đã thu đủ'],['today','Thi công hôm nay'],['loss','Dự kiến lỗ']]
export function list9(orders:Order[],paidById:Map<string,number>,spentById:Map<string,number>,today:string,includes:(day:string)=>boolean,q='',status='',scope='all',sort='new'){
 const term=fold(q)
 const rows=orders.filter(o=>includes(o.closed_day)&&(!status||status===o.status)&&(!term||
 [o.title,o.order_code,o.customer,o.phone,o.address,o.assignee].some(s=>fold(s||'').includes(term)))).map(order=>{
 const paid=paidById.get(order.id)??0,spent=spentById.get(order.id)??0
 const due=Math.max(0,order.amount-paid),profit=projectAmounts(order,spent).company
 const overdue=due>0&&!!order.payment_due&&order.payment_due<today
 const tags=['all',due?'due':'paid']
 if(overdue)tags.push('late')
 if(installationCovers(order,today)&&order.status!=='Đã bàn giao')tags.push('today')
 if(profit<0)tags.push('loss')
 return {order,paid,spent,due,profit,overdue,tags}
 })
 const counts=scopes.map(([key,label])=>({key,label,count:rows.filter(r=>r.tags.includes(key)).length}))
 const selected=rows.filter(r=>r.tags.includes(scope)).sort((a,b)=>
 (sort==='due'?b.due-a.due:sort==='profit'?b.profit-a.profit:sort==='date'?(a.order.payment_due||'9999').localeCompare(b.order.payment_due||'9999'):0)
 ||b.order.closed_day.localeCompare(a.order.closed_day)||a.order.id.localeCompare(b.order.id))
 return {selected,counts}
}
