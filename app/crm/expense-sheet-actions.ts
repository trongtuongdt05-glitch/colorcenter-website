'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { expenseAccess } from './expense-lock';
import { currentCrmUser } from '../../lib/crm-auth';
import { mutation, records } from '../../lib/supabase';
import { parseDisplayDate } from './model';
import { sheetTotals } from './expense-sheet-model';

const url = '/crm?tab=expenses';
const uuid = z.string().uuid();
const displayDate = z.string().transform(value=>parseDisplayDate(value.trim())).pipe(z.string());
const amount = z.number().int().min(0).max(1_000_000_000_000);
const count = z.number().min(0).max(10000);
const name = z.string().trim().min(1).max(160);
const note = z.string().trim().max(500);
const sheetSchema = z.object({
  vat:z.number().min(0).max(100), pit:z.number().min(0).max(100), overtimeFactor:z.number().min(0).max(10),
  materials:z.array(z.object({item:name,quantity:count.positive(),unitPrice:amount,note})).max(50),
  labor:z.array(z.object({name,days:count,dailyRate:amount,overtime:count,overtimeRate:amount.nullable()})).max(50),
  advances:z.array(z.object({day:displayDate,amount:amount.positive(),note})).max(50),
});

export async function saveExpenseSheet(form: FormData) {
  const actor = await currentCrmUser();
  if (!actor || actor.role === 'staff') redirect('/crm');
  const row = z.object({id:uuid,order_id:uuid,expense_day:displayDate,revision:z.string().regex(/^\d{0,9}$/)}).safeParse(Object.fromEntries(form));
  const destination = row.success && row.data.revision !== '' ? url + '&sheet=' + row.data.id : url;
  let details:unknown;
  try { details = JSON.parse(String(form.get('details') ?? '')); }
  catch { redirect(destination + '&error=sheet-input#phieu-chi'); }
  const parsed = sheetSchema.safeParse(details);
  if (!row.success || !parsed.success) redirect(destination + '&error=sheet-input#phieu-chi');
  const totals = sheetTotals(parsed.data);
  if ((!parsed.data.materials.length && !parsed.data.labor.length && !parsed.data.advances.length) ||
    totals.spent > 1_000_000_000_000 || totals.advance > 1_000_000_000_000)
    redirect(destination + '&error=sheet-input#phieu-chi');
  const {id,revision,...fields} = row.data;
  let stale = false;
  let locked = false;
  try {
    const payload = {...fields, details:parsed.data};
    if (revision === '') await records('crm_expense_sheets?on_conflict=id',mutation('POST',{...payload,id},'resolution=ignore-duplicates,return=minimal'));
    else {
      const access = actor.role === 'manager' ? await expenseAccess('crm_expense_sheets',id,fields.order_id) : null;
      locked = access?.locked ?? false;
      if (!locked) {
        const scope = access ? '&order_id=eq.' + access.orderId : '';
        const rows = await records(`crm_expense_sheets?id=eq.${id}&revision=eq.${revision}${scope}`,mutation('PATCH',{...payload,revision:Number(revision)+1},'return=representation'));
        stale = rows.length === 0;
      }
    }
  } catch {
    redirect(destination + '&error=save#phieu-chi');
  }
  if (locked) redirect(url + '&error=expense-locked');
  if (stale) redirect(destination + '&error=sheet-stale#phieu-chi');
  revalidatePath('/crm');
  redirect(url + '&sheet=' + id + '&saved=1#phieu-chi');
}

export async function deleteExpenseSheet(form: FormData) {
  const actor = await currentCrmUser();
  if (!actor || actor.role === 'staff') redirect('/crm');
  const id = uuid.safeParse(form.get('id'));
  if (!id.success) redirect(url + '&error=input');
  let locked = false;
  try {
    const access = actor.role === 'manager' ? await expenseAccess('crm_expense_sheets',id.data) : null;
    locked = access?.locked ?? false;
    if (!locked) {
      const scope = access ? '&order_id=eq.' + access.orderId : '';
      const rows = await records('crm_expense_sheets?id=eq.' + id.data + scope,{method:'DELETE',headers:{Prefer:'return=representation'}});
      if (!rows.length) throw new Error('Expense missing');
    }
  } catch {
    redirect(url + '&error=save');
  }
  if (locked) redirect(url + '&error=expense-locked');
  revalidatePath('/crm');
  redirect(url + '&saved=1');
}
