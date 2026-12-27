'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { crmRoles, crmUser, currentCrmUser, isOwner, type AuthUser } from '../../lib/crm-auth';
import { mutation, supabase } from '../../lib/supabase';

const accountsUrl = '/crm?tab=accounts';
const accountId = z.string().uuid();

async function requireSenior() {
  const actor = await currentCrmUser();
  if (actor?.role !== 'senior') redirect('/crm');
  return actor;
}

async function editableAccount(id:string, actorId:string) {
  if (id === actorId) throw new Error('Protected account');
  const response = await supabase('/auth/v1/admin/users/' + id);
  if (!response.ok) throw new Error('Account missing');
  const account = crmUser(await response.json() as AuthUser);
  if (!account || account.owner) throw new Error('Protected account');
}

export async function saveAccount(form: FormData) {
  const actor = await requireSenior();
  const parsed = z.object({
    id:accountId.optional(), name:z.string().trim().min(1).max(100), email:z.string().trim().email().max(254),
    role:z.enum(crmRoles), password:z.string().max(72),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect(accountsUrl + '&error=input');
  const {id, name, email, role, password} = parsed.data;
  if (isOwner(email) || ((!id || password) && (password.length < 12 || Buffer.byteLength(password) > 72)))
    redirect(accountsUrl + '&error=input');
  try {
    if (id) await editableAccount(id, actor.id);
    const response = await supabase('/auth/v1/admin/users' + (id ? '/' + id : ''), mutation(id ? 'PUT' : 'POST', {
      email, email_confirm:true, app_metadata:{crm_role:role, crm_name:name}, ...(password ? {password} : {}),
    }));
    if (!response.ok) throw new Error('Account update failed');
  } catch {
    redirect(accountsUrl + '&error=save');
  }
  redirect(accountsUrl + '&saved=1');
}

export async function removeAccount(form: FormData) {
  const actor = await requireSenior();
  const id = accountId.safeParse(form.get('id'));
  if (!id.success) redirect(accountsUrl + '&error=input');
  try {
    await editableAccount(id.data, actor.id);
    const response = await supabase('/auth/v1/admin/users/' + id.data, {method:'DELETE'});
    if (!response.ok) throw new Error('Account removal failed');
  } catch {
    redirect(accountsUrl + '&error=save');
  }
  redirect(accountsUrl + '&saved=1');
}

export async function linkAttendanceAccount(form:FormData) {
  const actor = await requireSenior();
  const parsed = z.object({account:accountId,employee:accountId.or(z.literal(''))}).safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect(accountsUrl + '&error=input');
  const {account,employee} = parsed.data;
  try {
    await editableAccount(account,actor.id);
    const response = await supabase('/rest/v1/rpc/crm_link_employee_account',mutation('POST',{account,employee:employee || null}));
    if (!response.ok) throw new Error('Không liên kết được tài khoản.');
  } catch {
    redirect(accountsUrl + '&error=attendance-link');
  }
  redirect(accountsUrl + '&saved=1');
}
