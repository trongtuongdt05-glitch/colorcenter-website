begin;
alter table public.crm_employees add column if not exists auth_user_id uuid unique references auth.users(id) on delete set null;

create or replace function public.crm_link_employee_account(account uuid, employee uuid)
returns void language plpgsql set search_path = '' as $$
begin
  update public.crm_employees set auth_user_id=null where auth_user_id=account and id is distinct from employee;
  if employee is not null then
    update public.crm_employees set auth_user_id=account where id=employee and (auth_user_id is null or auth_user_id=account);
    if not found then raise exception 'Employee missing or already linked'; end if;
  end if;
end;
$$;
revoke all on function public.crm_link_employee_account(uuid,uuid) from public,anon,authenticated;
grant execute on function public.crm_link_employee_account(uuid,uuid) to service_role;
notify pgrst, 'reload schema';
commit;
