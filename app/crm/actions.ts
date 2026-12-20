'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { currentCrmUser } from '../../lib/crm-auth';
import { mutation, records } from '../../lib/supabase';
import { expenseAmounts, parseDimension, installationEnd, parseDisplayDate, sources, stages, type Order } from './model';

const id = z.string().uuid();
const text = z.string().trim();
const date = text.transform(value => parseDisplayDate(value)).pipe(z.string());
const optionalDate = text.transform(value => value ? parseDisplayDate(value) ?? undefined : null).pipe(z.string().nullable());
const money = text.regex(/^(?:\d{1,13}|\d{1,3}(?:\.\d{3}){1,4})$/)
  .transform(value => Number(value.replaceAll('.', ''))).pipe(z.number().max(1_000_000_000_000));
const percentage = text.regex(/^\d{1,3}(?:[.,]\d{1,2})?$/)
  .transform(value => Number(value.replace(',', '.'))).pipe(z.number().max(100));
const order = z.object({
  designer:text.max(100), crew:text.max(160), acceptance_day:optionalDate, warranty_until:optionalDate,
  advance:money, commission_pct:percentage,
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
  if (!parsed.success) redirect('/crm?tab=orders&' + formTarget + '&error=input');
  const {id: orderId, install_duration, ...fields} = parsed.data;
  const end = fields.install_day ? installationEnd(fields.install_day, Number(install_duration)) : null;
  if ((fields.install_day && !end) || (!fields.install_day && install_duration))
    redirect('/crm?tab=orders&' + formTarget + '&error=dates');

  try {
    const schedule = {install_end_day:end, handover_day:end};
    if (editing) {
      const [previous] = await records<Order>(`crm_orders?id=eq.${orderId}&select=install_day,handover_day`);
      if (previous && !previous.install_day && !fields.install_day) schedule.handover_day = previous.handover_day;
      const rows = await records<Order>(`crm_orders?id=eq.${orderId}`,mutation('PATCH',{...fields,...schedule},'return=representation'));
      if (!rows.length) throw new Error('Order missing');
    } else {
      await records<Order>('crm_orders?on_conflict=id',mutation('POST',{...fields,...schedule,id:orderId,customer:fields.title.slice(0,120)},'resolution=ignore-duplicates,return=minimal'));
    }
  } catch {
    redirect('/crm?tab=orders&' + formTarget + '&error=save');
  }
  redirect(`/crm?tab=orders&order=${orderId}&saved=1`);
}

export async function addPayment(form: FormData) {
  const actor = await currentCrmUser();
  if (!actor || actor.role === 'staff') redirect('/crm');
  const parsed = z.object({id,order_id:id,paid_day:date,amount:money.pipe(z.number().min(1)),note:text.max(300)}).safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect('/crm?tab=orders&error=input');
  const target = `/crm?tab=orders&order=${parsed.data.order_id}`;
  try {
    await records('crm_payments?on_conflict=id',mutation('POST',parsed.data,'resolution=ignore-duplicates,return=minimal'));
  } catch {
    redirect(target + '&error=save');
  }
  redirect(target + '&saved=1');
}

export async function updateProgress(form: FormData) {
  const actor = await currentCrmUser();
  if (!actor) redirect('/crm');
  const filters = new URLSearchParams({tab:'orders'});
  for (const key of ['q', 'status'] as const) {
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

export async function addExpense(form: FormData) {
  const actor = await currentCrmUser();
  if (!actor || actor.role === 'staff') redirect('/crm');
  const target = '/crm?tab=expenses';
  const parsed = z.object({
    id, order_id:id, expense_day:date, unit_price:money.pipe(z.number().min(1)),
    width_m:text.transform(parseDimension).pipe(z.number()),
    height_m:text.transform(parseDimension).pipe(z.number()),
    labor:money, tax_pct:percentage, note:text.max(300),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect(target + '&error=input');
  const expense = {...parsed.data, quantity:1};
  const {total, net} = expenseAmounts(expense);
  if (total < 1 || total > 1_000_000_000_000 || net < 0) redirect(target + '&error=input');
  try {
    await records('crm_expenses?on_conflict=id', mutation('POST', expense,'resolution=ignore-duplicates,return=minimal'));
  } catch {
    redirect(target + '&error=save');
  }
  redirect(target + '&saved=1');
}
