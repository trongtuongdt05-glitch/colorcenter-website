'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { readCrew, writeCrew } from './crew';
import type { Employee, StockMaterial } from './operations-model';
import { designUrl } from './design-url';
import { expenseAccess } from './expense-lock';
import { currentCrmUser } from '../../lib/crm-auth';
import { mutation, records, SupabaseRecordsError } from '../../lib/supabase';
import { expenseAmounts, parseDimension, installationEnd, parseDisplayDate, sources, stages, type Order } from './model';

const id = z.string().uuid();
const text = z.string().trim();
const date = text.transform(value => parseDisplayDate(value)).pipe(z.string());
const optionalDate = text.transform(value => value ? parseDisplayDate(value) ?? undefined : null).pipe(z.string().nullable());
const money = text.regex(/^(?:\d{1,13}|\d{1,3}(?:\.\d{3}){1,4}|\d{1,3}(?:,\d{3}){1,4})$/)
  .transform(value => Number(value.replace(/[.,]/g, ''))).pipe(z.number().max(1_000_000_000_000));
const percentage = text.regex(/^\d{1,3}(?:[.,]\d{1,2})?$/)
  .transform(value => Number(value.replace(',', '.'))).pipe(z.number().max(100));
const order = z.object({
  designer:text.max(2048).refine(value => !value || Boolean(designUrl(value))), crew:text.max(8192), acceptance_day:optionalDate, warranty_until:optionalDate,
  commission_pct:percentage,
  id, title:text.min(1).max(200), phone:text.max(32),
  address:text.max(300), assignee:text.max(100), notes:text.max(3000), source:z.enum(sources).or(z.literal('')).transform(value => value || null),
  survey_day:optionalDate, install_day:optionalDate, payment_due:optionalDate,
  install_duration:text.regex(/^\d{0,4}$/), closed_day:date, status:z.enum(stages), amount:money,
});

export async function saveOrder(form: FormData) {
  const actor = await currentCrmUser();
  if (!actor || actor.role === 'staff') redirect('/crm');
  const parsed = order.safeParse(Object.fromEntries(form));
  const submittedId = id.safeParse(form.get('id'));
  const editing = form.get('edit') === '1' && submittedId.success;
  const formTarget = editing ? 'order=' + submittedId.data : 'new=1';
  if (!parsed.success) redirect('/crm?tab=orders&' + formTarget + '&error=input#don-hang');
  const {id: orderId, install_duration, ...fields} = parsed.data;
  const end = fields.install_day ? installationEnd(fields.install_day, Number(install_duration)) : null;
  if ((fields.install_day && !end) || (!fields.install_day && install_duration))
    redirect('/crm?tab=orders&' + formTarget + '&error=dates#don-hang');

  try {
    const assignment: {assignee_employee_id?:string|null;material_ids?:string[]} = {};
    if (form.has('assignee_employee_id')) {
      const selected = id.or(z.literal('')).parse(form.get('assignee_employee_id'));
      assignment.assignee_employee_id = selected || null;
      if (selected) {
        const [employee] = await records<Employee>('crm_employees?id=eq.' + selected);
        if (!employee) throw new Error('Employee missing');
        fields.assignee = employee.name;
      }
    }
    const crew = readCrew(fields.crew);
    const employeeIds = [...new Set(crew.flatMap(row=>row.employeeId ? [id.parse(row.employeeId)] : []))];
    if (employeeIds.length) {
      const employees = await records<Employee>('crm_employees?id=in.(' + employeeIds.join(',') + ')');
      const names = new Map(employees.map(employee=>[employee.id,employee.name]));
      if (names.size !== employeeIds.length) throw new Error('Crew member missing');
      fields.crew = writeCrew(crew.map(row=>row.employeeId ? {...row,name:names.get(row.employeeId)!} : row));
    }
    if (form.has('materials_present')) {
      const chosen = [...new Set(z.array(id).parse(form.getAll('material_ids')))];
      if (chosen.length) {
        const materials = await records<StockMaterial>('crm_materials?id=in.(' + chosen.join(',') + ')&select=id');
        if (materials.length !== chosen.length) throw new Error('Material missing');
      }
      assignment.material_ids = chosen;
    }
    const schedule = {...assignment,install_end_day:end, handover_day:end};
    if (editing) {
      const [previous] = await records<Order>(`crm_orders?id=eq.${orderId}&select=install_day,handover_day,designer`);
      if (previous?.designer && !designUrl(previous.designer) && !fields.designer) fields.designer = previous.designer;
      if (previous && !previous.install_day && !fields.install_day) schedule.handover_day = previous.handover_day;
      const rows = await records<Order>(`crm_orders?id=eq.${orderId}`,mutation('PATCH',{...fields,...schedule},'return=representation'));
      if (!rows.length) throw new Error('Order missing');
    } else {
      await records<Order>('crm_orders?on_conflict=id',mutation('POST',{...fields,...schedule,id:orderId,customer:fields.title.slice(0,120)},'resolution=ignore-duplicates,return=minimal'));
    }
  } catch (error) {
    let reason = 'save';
    if (error instanceof SupabaseRecordsError) {
      if (['PGRST204','PGRST205','42703','42P01'].includes(error.code ?? '')) reason = 'order-schema';
      else if (error.code === '42501' || error.status === 401 || error.status === 403) reason = 'order-permission';
    }
    redirect('/crm?tab=orders&' + formTarget + '&error=' + reason + '#don-hang');
  }
  revalidatePath('/crm');
  redirect(`/crm?tab=orders&order=${orderId}&saved=1#don-hang`);
}

const paymentSchema = z.object({
  id, order_id:id, paid_day:date, amount:money.pipe(z.number().min(1)), note:text.max(300),
});

export async function savePayment(form: FormData) {
  const actor = await currentCrmUser();
  if (!actor || actor.role === 'staff') redirect('/crm');
  const orderId = id.safeParse(form.get('order_id'));
  if (!orderId.success) redirect('/crm?tab=orders&error=input');
  const target = `/crm?tab=orders&order=${orderId.data}`;
  const editing = form.get('edit') === '1';
  const paymentId = id.safeParse(form.get('id'));
  const retry = editing && paymentId.success ? target + '&payment=' + paymentId.data : target;
  const parsed = paymentSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect(retry + '&error=input#don-hang');
  const {id:payment, order_id, ...values} = parsed.data;
  try {
    if (editing) {
      const rows = await records(`crm_payments?id=eq.${payment}&order_id=eq.${order_id}`, mutation('PATCH',values,'return=representation'));
      if (!rows.length) throw new Error('Payment missing');
    } else {
      await records('crm_payments?on_conflict=id', mutation('POST',parsed.data,'resolution=ignore-duplicates,return=minimal'));
    }
  } catch {
    redirect(retry + '&error=save#don-hang');
  }
  revalidatePath('/crm');
  redirect(target + '&saved=1#don-hang');
}

export async function deletePayment(form: FormData) {
  const actor = await currentCrmUser();
  if (!actor || actor.role === 'staff') redirect('/crm');
  const parsed = z.object({id,order_id:id}).safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect('/crm?tab=orders&error=input');
  const target = `/crm?tab=orders&order=${parsed.data.order_id}`;
  try {
    const rows = await records(`crm_payments?id=eq.${parsed.data.id}&order_id=eq.${parsed.data.order_id}`,{
      method:'DELETE', headers:{Prefer:'return=representation'},
    });
    if (!rows.length) throw new Error('Payment missing');
  } catch {
    redirect(target + '&error=save#don-hang');
  }
  revalidatePath('/crm');
  redirect(target + '&saved=1#don-hang');
}

export async function updateProgress(form: FormData) {
  const actor = await currentCrmUser();
  if (!actor || actor.role==='staff') redirect('/crm');
  const filters = new URLSearchParams({tab:'orders'});
  for (const key of ['q','status','sort','scope','from','to'] as const) {
    const value = form.get('filter_' + key);
    if (typeof value === 'string' && value) filters.set(key, value.slice(0, 200));
  }
  const parsed = z.object({id, status:z.enum(stages)}).safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect('/crm?' + filters + '&error=input');
  const fields = {status:parsed.data.status};
  try {
    const rows = await records<Order>(`crm_orders?id=eq.${parsed.data.id}`,mutation('PATCH',fields,'return=representation'));
    if (!rows.length) throw new Error('Order missing');
  } catch {
    redirect('/crm?' + filters + '&error=save');
  }
  redirect('/crm?' + filters + '&saved=1');
}

const expensesUrl = '/crm?tab=expenses';
const expenseFields = z.object({
  id, order_id:id, expense_day:date, unit_price:money.pipe(z.number().min(1)),
  labor:money, tax_pct:percentage, note:text.max(300),
});
const dimensions = z.object({
  width_m:text.transform(parseDimension).pipe(z.number()),
  height_m:text.transform(parseDimension).pipe(z.number()),
});
const expenseQuantity = text.regex(/^\d{1,5}$/).transform(Number).pipe(z.number().int().min(1).max(10000));

export async function saveExpense(form: FormData) {
  const actor = await currentCrmUser();
  if (!actor || actor.role === 'staff') redirect('/crm');
  const fields = Object.fromEntries(form);
  const parsed = expenseFields.safeParse(fields);
  if (!parsed.success) redirect(expensesUrl + '&error=input');
  const {id: expenseId, ...values} = parsed.data;
  const editing = form.get('edit') === '1';
  const target = editing ? expensesUrl + '&expense=' + expenseId : expensesUrl;

  let size: {quantity:number; width_m:number|null; height_m:number|null};
  if (editing && fields.quantity !== undefined) {
    const quantity = expenseQuantity.safeParse(fields.quantity);
    if (!quantity.success) redirect(target + '&error=input');
    size = {quantity:quantity.data, width_m:null, height_m:null};
  } else {
    const parsedSize = dimensions.safeParse(fields);
    if (!parsedSize.success) redirect(target + '&error=input');
    size = {quantity:1, ...parsedSize.data};
  }

  const expense = {...values, ...size};
  const {total, net} = expenseAmounts(expense);
  if (total < 1 || total > 1_000_000_000_000 || net < 0) redirect(target + '&error=input');
  let locked = false;
  try {
    if (editing) {
      const access = actor.role === 'manager' ? await expenseAccess('crm_expenses',expenseId,values.order_id) : null;
      locked = access?.locked ?? false;
      if (!locked) {
        const scope = access ? '&order_id=eq.' + access.orderId : '';
        const rows = await records(`crm_expenses?id=eq.${expenseId}${scope}`, mutation('PATCH', expense, 'return=representation'));
        if (!rows.length) throw new Error('Expense missing');
      }
    } else {
      await records('crm_expenses?on_conflict=id', mutation('POST', {...expense,id:expenseId},'resolution=ignore-duplicates,return=minimal'));
    }
  } catch {
    redirect(target + '&error=save');
  }
  if (locked) redirect(expensesUrl + '&error=expense-locked');
  revalidatePath('/crm');
  redirect(expensesUrl + '&saved=1');
}

export async function deleteExpense(form: FormData) {
  const actor = await currentCrmUser();
  if (!actor || actor.role === 'staff') redirect('/crm');
  const expenseId = id.safeParse(form.get('id'));
  if (!expenseId.success) redirect(expensesUrl + '&error=input');

  let locked = false;
  try {
    const access = actor.role === 'manager' ? await expenseAccess('crm_expenses',expenseId.data) : null;
    locked = access?.locked ?? false;
    if (!locked) {
      const scope = access ? '&order_id=eq.' + access.orderId : '';
      const rows = await records(`crm_expenses?id=eq.${expenseId.data}${scope}`, {method:'DELETE', headers:{Prefer:'return=representation'}});
      if (!rows.length) throw new Error('Expense missing');
    }
  } catch {
    redirect(expensesUrl + '&error=save');
  }
  if (locked) redirect(expensesUrl + '&error=expense-locked');
  revalidatePath('/crm');
  redirect(expensesUrl + '&saved=1');
}

export async function deleteOrder(form: FormData) {
  const actor = await currentCrmUser();
  if (actor?.role !== 'senior') redirect('/crm');
  const orderId = id.safeParse(form.get('id'));
  const list = '/crm?tab=orders';
  if (!orderId.success) redirect(list + '&error=input');

  try {
    const rows = await records('crm_orders?id=eq.' + orderId.data, {
      method:'DELETE',
      headers:{Prefer:'return=representation'},
    });
    if (!rows.length) throw new Error('Order missing');
  } catch (error) {
    const reason = error instanceof SupabaseRecordsError && error.code === '23503' ? 'order-linked' : 'order-delete';
    redirect(list + '&order=' + orderId.data + '&error=' + reason + '#don-hang');
  }
  revalidatePath('/crm');
  redirect(list + '&deleted=1');
}
