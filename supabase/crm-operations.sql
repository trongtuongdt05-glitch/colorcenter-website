begin;
create sequence if not exists public.crm_employee_codes;
create sequence if not exists public.crm_material_codes;
create table if not exists public.crm_employees (
  id uuid primary key default gen_random_uuid(),
  code text unique not null default ('NV-' || nextval('public.crm_employee_codes')::text),
  name text not null check (length(trim(name)) between 1 and 100),
  phone text not null default '',
  daily_rate bigint not null check (daily_rate between 0 and 1000000000)
);
create table if not exists public.crm_materials (
  id uuid primary key default gen_random_uuid(),
  code text unique not null default ('VT-' || nextval('public.crm_material_codes')::text),
  name text not null check (length(trim(name)) between 1 and 140),
  unit text not null check (length(trim(unit)) between 1 and 30),
  stock numeric(15,3) not null default 0 check (stock >= 0),
  unit_price bigint not null default 0 check (unit_price between 0 and 1000000000)
);
alter table public.crm_orders add column if not exists material_ids uuid[] not null default '{}';
alter table public.crm_orders add column if not exists assignee_employee_id uuid references public.crm_employees(id);

create table if not exists public.crm_attendance (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.crm_orders(id),
  employee_id uuid not null references public.crm_employees(id),
  work_day date not null,
  start_time time not null,
  end_time time not null,
  break_minutes int not null default 0 check (break_minutes between 0 and 720),
  overtime_factor numeric(4,2) not null default 1.5 check (overtime_factor between 0 and 10),
  daily_rate bigint not null check (daily_rate between 0 and 1000000000),
  note text not null default '',
  work_minutes integer generated always as (
    (extract(epoch from (end_time - start_time))/60)::int + case when end_time < start_time then 1440 else 0 end - break_minutes
  ) stored,
  check (work_minutes between 1 and 1439),
  unique(employee_id, work_day, start_time),
  constraint crm_attendance_sheet_fk foreign key(id) references public.crm_expense_sheets(id) deferrable initially deferred
);
create or replace function public.crm_sync_attendance_sheet() returns trigger language plpgsql set search_path = '' as $$
declare
  worker text;
  extra int;
  regular int;
begin
  if tg_op = 'DELETE' then
    delete from public.crm_expense_sheets where id = old.id;
    return old;
  end if;
  select name into strict worker from public.crm_employees where id = new.employee_id;
  regular := least(480, new.work_minutes);
  extra := greatest(0, new.work_minutes - 480);
  insert into public.crm_expense_sheets(id, order_id, expense_day, details)
  values(new.id, new.order_id, new.work_day, jsonb_build_object(
    'attendanceId',new.id,'vat',0,'pit',0,'overtimeFactor',new.overtime_factor,
    'materials',jsonb_build_array(),'advances',jsonb_build_array(),
    'labor',jsonb_build_array(jsonb_build_object('name',worker,'workDay',new.work_day,
      'days',regular::numeric/480,'dailyRate',new.daily_rate,'overtime',0,'overtimeRate',null,
      'overtimeEntries',case when extra = 0 then jsonb_build_array() else jsonb_build_array(jsonb_build_object(
        'day',new.work_day,'hours',extra::numeric/60,'rate',null,'note',new.note)) end
    ))
  ))
  on conflict(id) do update set order_id=excluded.order_id,expense_day=excluded.expense_day,
    details=excluded.details,revision=public.crm_expense_sheets.revision+1;
  return new;
end;
$$;
drop trigger if exists crm_attendance_sync on public.crm_attendance;
create trigger crm_attendance_sync after insert or update or delete on public.crm_attendance
for each row execute function public.crm_sync_attendance_sheet();
alter table public.crm_employees enable row level security;
alter table public.crm_materials enable row level security;
alter table public.crm_attendance enable row level security;
revoke all on public.crm_employees,public.crm_materials,public.crm_attendance from public,anon,authenticated;
revoke all on function public.crm_sync_attendance_sheet() from public,anon,authenticated;
grant select,insert,update,delete on public.crm_employees,public.crm_materials,public.crm_attendance to service_role;
grant usage on sequence public.crm_employee_codes,public.crm_material_codes to service_role;
notify pgrst, 'reload schema';
commit;
