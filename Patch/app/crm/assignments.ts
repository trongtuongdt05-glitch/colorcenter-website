import {allRows} from './data'
import {readCrew} from './crew'
import type {Order} from './model'
export function assigned(o:Pick<Order,'assignee_employee_id'|'crew'>,id:string){
 return !!id&&(o.assignee_employee_id===id||readCrew(o.crew).some(c=>c.employeeId===id))
}
export async function assignedTitles(authId:string){
 const [worker]=await allRows<{id:string}>('crm_employees',{auth_user_id:'eq.'+authId,archived_at:'is.null',select:'id'})
 if(!worker)return []
 const orders=await allRows<Pick<Order,'id'|'title'|'assignee_employee_id'|'crew'>>('crm_orders',{select:'id,title,assignee_employee_id,crew'})
 return orders.filter(o=>assigned(o,worker.id)).map(({id,title})=>({id,title}))
}
