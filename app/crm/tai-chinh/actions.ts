'use server'
import {redirect} from 'next/navigation'
import {currentCrmUser} from '../../../lib/crm-auth'
import {records,mutation} from '../../../lib/supabase'
import {z} from 'zod'
import {period} from './data'
import {vietnamDay} from '../model'
import type {Entry} from './model'
export async function save(form:FormData){
 const user=await currentCrmUser()
 if(!user?.owner)redirect('/crm')
 const {key,start,end}=period(String(form.get('period')))
 const url='/crm/tai-chinh?period='+key
 const uuid=z.string().uuid()
 try{
  if(form.get('agree')!=='on')throw Error()
  const common={actor:user.id,id:uuid.parse(form.get('id')),note:z.string().trim().min(1).max(250).parse(form.get('note'))}
  let line
  if(form.get('reverse')){
   const [e]=await records<Entry>('cc_finance?id=eq.'+uuid.parse(form.get('reverse')))
   if(!e||e.reversal||e.day<start||e.day>end)throw Error()
   line={...common,day:e.day,ref:e.ref,kind:e.kind,project:e.project,sheet:e.sheet,amount:e.amount,reversal:e.id}
  }else{
   const fields=z.object({kind:z.enum(['opening','inflow','outflow','overhead','vatOut','vatIn','refund','tax']),day:z.string().date(),ref:z.string().trim().min(1).max(80),amount:z.coerce.number().int().positive().max(1e12)}).parse(Object.fromEntries(form))
   if(fields.day<start||fields.day>end||fields.day>vietnamDay(new Date()))throw Error()
   const project=fields.kind==='vatOut'?uuid.parse(form.get('project')):null
   const sheet=['refund','vatIn'].includes(fields.kind)?uuid.parse(form.get(fields.kind)):null
   if(sheet){
    const [s]=await records<{expense_day:string}>('crm_expense_sheets?id=eq.'+sheet+'&select=expense_day')
    if(!s||fields.day<s.expense_day)throw Error()
   }
   line={...common,...fields,project,sheet}
  }
  await records('cc_finance',mutation('POST',line))
 }catch{redirect(url+'&failed=1')}
 redirect(url+'&saved=1')
}
