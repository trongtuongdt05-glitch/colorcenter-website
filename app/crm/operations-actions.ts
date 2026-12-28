'use server';
import {assigned} from './assignments';
import { shiftParts, clock24, defaultOvertimeFactor } from './operations-model';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { currentCrmUser } from '../../lib/crm-auth';
import { mutation, records, SupabaseRecordsError } from '../../lib/supabase';
import { expenseAccess } from './expense-lock';
import { parseDisplayDate } from './model';
import type { Attendance, Employee } from './operations-model';

const id = z.string().uuid();
const editId = id.or(z.literal(''));
const money = z.string().regex(/^(?:\d+|\d{1,3}(?:,\d{3})+)$/).transform(value=>Number(value.replaceAll(',',''))).pipe(z.number().int().min(0).max(1_000_000_000));
const text = (n:number) => z.string().trim().max(n);
const numeric = (max:number) => z.string().regex(/^\d+(?:\.\d{1,3})?$/).transform(Number).pipe(z.number().min(0).max(max));
const employee = z.object({id:editId,name:text(100).min(1),phone:text(32),daily_rate:money});
const material = z.object({id:editId,name:text(140).min(1),unit:text(30).min(1),stock:numeric(999_999_999_999),unit_price:money});
const attendance = z.object({
  id:editId,employee_id:id.optional(),order_id:id,work_day:text(10).transform(parseDisplayDate).pipe(z.string()),
  start_time:z.string().regex(clock24),
  shift_finish:z.string().regex(clock24),
  extra_start:z.string().regex(clock24).or(z.literal('')).optional().default(''),
  extra_end:z.string().regex(clock24).or(z.literal('')).optional().default(''),
  rest:z.coerce.number().int().min(0).max(720),
});
async function authorize() {
  const user = await currentCrmUser();
  if (!user || user.role === 'staff') redirect('/crm');
  return user;
}
async function store(table:string, key:string, values:object) {
  const path = key ? table + '?id=eq.' + key : table;
  const rows = await records(path,mutation(key ? 'PATCH' : 'POST',values,'return=representation'));
  if (!rows.length) throw new Error('Không tìm thấy bản ghi.');
}
async function saveCatalog(tab:string, table:string, schema:typeof employee | typeof material, form:FormData) {
  await authorize();
  const url = '/crm?tab=' + tab;
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect(url + '&error=input');
  const {id:key,...values} = parsed.data;
  let stale=false;
  try {
    if (key && table==='crm_materials') {
      const before=numeric(999_999_999_999).parse(form.get('initial_stock'));
      const saved=await records('crm_materials?id=eq.'+key+'&stock=eq.'+before,mutation('PATCH',values,'return=representation'));
      stale=!saved.length;
    } else await store(table,key,values);
  }
  catch { redirect(url + '&error=save'); }
  revalidatePath('/crm');
  if(stale) redirect(url+'&error=stock-stale');
  redirect(url + '&saved=1');
}
export async function saveEmployee(form:FormData) { await saveCatalog('employees','crm_employees',employee,form); }
export async function saveMaterial(form:FormData) { await saveCatalog('materials','crm_materials',material,form); }

export async function saveAttendance(form:FormData) {
  const actor = await currentCrmUser();
  if (!actor) redirect('/crm');
  const url = '/crm?tab=attendance';
  const parsed = attendance.safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect(url + '&error=input');
  const {id:key,employee_id,...values} = parsed.data;
  const target = url + '&day=' + values.work_day;
  const retry = target + '&open=1' + (key && actor.role !== 'staff' ? '&edit=' + key : '');
  if (actor.role === 'staff' && key) redirect(retry + '&error=attendance-own');
  if (actor.role !== 'staff' && !employee_id) redirect(retry + '&error=input');
  const parts=shiftParts(values.start_time,values.shift_finish,values.rest,values.extra_start,values.extra_end);
  if(!parts) redirect(retry+'&error=attendance-hours');
  if (key && actor.role === 'manager') {
    const access = await expenseAccess('crm_expense_sheets',key,values.order_id).catch(()=>null);
    if (!access) redirect(url + '&error=attendance-save');
    if (access.locked) redirect(url + '&error=expense-locked');
  }
  try {
    const employeeFilter = actor.role === 'staff' ? 'auth_user_id=eq.' + id.parse(actor.id) : 'id=eq.' + employee_id;
    const [worker] = await records<Employee>('crm_employees?' + employeeFilter + '&archived_at=is.null');
    if (!worker) throw new Error('Không tìm thấy nhân viên.');
    if(actor.role==='staff'){
      const [job]=await records<{assignee_employee_id:string|null;crew:string}>('crm_orders?id=eq.'+values.order_id+'&select=assignee_employee_id,crew');
      if(!job||!assigned(job,worker.id))throw new Error('Unassigned');
    }
    const [previous] = key ? await records<Attendance>('crm_attendance?id=eq.' + key) : [];
    const daily_rate = previous?.employee_id === worker.id ? previous.daily_rate : worker.daily_rate;
    await store('crm_attendance',key,{work_day:values.work_day,order_id:values.order_id,start_time:values.start_time,
      shift_finish:values.shift_finish,extra_start:values.extra_start||null,end_time:values.extra_end||values.shift_finish,
      employee_id:worker.id,daily_rate,break_minutes:parts.break_minutes,overtime_factor:previous?.overtime_factor ?? defaultOvertimeFactor});
  } catch (e) { redirect(retry + (e instanceof SupabaseRecordsError && e.code==='CC007'?'&error=pay-locked':e instanceof SupabaseRecordsError && ['23P01','23505'].includes(e.code??'') ? '&error=overlap':'&error=attendance-save')); }
  revalidatePath('/crm');
  redirect('/crm/cham-cong/'+values.work_day);
}

async function updateArchive(form:FormData,tab:string,table:string) {
  await authorize();
  const url = '/crm?tab=' + tab;
  const parsed = id.safeParse(form.get('id'));
  if (!parsed.success) redirect(url + '&error=input');
  const restore = form.get('restore') === '1';
  try { await store(table,parsed.data,{archived_at:restore ? null : new Date().toISOString()}); }
  catch { redirect(url + '&error=save'); }
  revalidatePath('/crm');
  redirect(url + (restore ? '&archived=1' : '') + '&saved=1');
}

export async function archiveEmployee(form:FormData) { await updateArchive(form,'employees','crm_employees'); }
export async function archiveMaterial(form:FormData) { await updateArchive(form,'materials','crm_materials'); }

export async function saveCashReturn(form:FormData) {
  await authorize();
  const parsed = z.object({id,employee_id:id,entry_day:text(10).transform(parseDisplayDate).pipe(z.string()),
    amount:z.string().regex(/^(?:\d+|\d{1,3}(?:,\d{3})+)$/).transform(v=>Number(v.replaceAll(',',''))).pipe(z.number().int().min(1).max(1_000_000_000_000)),
    note:text(500),
  }).safeParse(Object.fromEntries(form));
  const employee = id.safeParse(form.get('employee_id'));
  const url = employee.success ? '/crm?tab=fund&employee=' + employee.data : '/crm?tab=employees';
  if (!parsed.success) redirect(url + '&error=input');
  try {
    const existing = await records<{id:string}>('crm_employee_cash_returns?id=eq.'+parsed.data.id+'&select=id');
    if (!existing.length) {
      const [wallet] = await records<{balance:number}>('crm_employee_wallet_balances?id=eq.'+parsed.data.employee_id+'&select=balance');
      if (parsed.data.amount > Number(wallet?.balance ?? 0)) throw new Error('wallet-balance');
      await records('crm_employee_cash_returns?on_conflict=id',mutation('POST',parsed.data,'resolution=ignore-duplicates,return=minimal'));
    }
  } catch (error) { redirect(url + ((error instanceof SupabaseRecordsError && error.code==='CC006') || (error instanceof Error && error.message === 'wallet-balance') ? '&error=wallet-balance' : '&error=save')); }
  revalidatePath('/crm');
  redirect(url + '&saved=1');
}
