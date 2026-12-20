import { cookies } from 'next/headers';
import { sessionCookie } from './admin-auth';
import { adminConfigured, supabase } from './supabase';

export const crmRoles = ['senior', 'manager', 'staff'] as const;
export type CrmRole = typeof crmRoles[number];
export const crmRoleNames: Record<CrmRole, string> = {
  senior: 'Quản lý cấp cao',
  manager: 'Quản lý',
  staff: 'Nhân viên',
};

export type AuthUser = {id: string; email?: string; app_metadata?: {crm_role?: unknown; crm_name?: unknown}};
export const isOwner = (email?: string) => Boolean(email && email.toLowerCase() === process.env.ADMIN_EMAIL?.trim().toLowerCase());

export function crmUser(user?: AuthUser) {
  if (!user?.id || !user.email) return null;
  const owner = isOwner(user.email);
  const role = owner ? 'senior' : crmRoles.find(role => role === user.app_metadata?.crm_role);
  if (!role) return null;
  const name = typeof user.app_metadata?.crm_name === 'string' ? user.app_metadata.crm_name : user.email;
  return {id:user.id, email:user.email, name, role, owner};
}

export async function currentCrmUser() {
  if (!adminConfigured()) return null;
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return null;
  try {
    const response = await supabase('/auth/v1/user', {}, {token});
    return response.ok ? crmUser(await response.json()) : null;
  } catch {
    return null;
  }
}
