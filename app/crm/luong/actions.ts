'use server'
import {audit} from "./audit"
import {currentCrmUser} from '../../../lib/crm-auth'
import {records,mutation} from '../../../lib/supabase'
import {redirect} from 'next/navigation'
import {z} from 'zod'
import {monthOf} from './data'
export async function recordPay(form:FormData){
 const user=await currentCrmUser()
 if(!user?.owner)redirect('/crm')
 const month=String(form.get('month'))
 if(monthOf(month)!==month)redirect('/crm/luong')
 const url='/crm/luong?month='+month
 const parsed=z.object({id:z.string().uuid(),kind:z.enum(['lock','open','bonus','allowance','advance','pit','deduct','pay']),memo:z.string().trim().min(1).max(250),amount:z.coerce.number().int().min(0).max(1e12),employee:z.string().uuid().nullable()}).safeParse({...Object.fromEntries(form),employee:form.get('employee')})
 if(!parsed.success||form.get('confirm')!=='on')redirect(url+'&failed=1')
 try{if(parsed.data.kind==='lock'&&(await audit(month)).issues.length)throw Error('audit')
 await records('cc_pay_events',mutation('POST',{...parsed.data,period:month+'-01',actor:user.id}))}
 catch{redirect(url+'&failed=1')}
 redirect(url+'&saved=1')
}
