-- Install the missing daily view only on the original schema. Preserve a custom view.
begin;
create or replace function public.cc6_refresh_day(emp uuid, d date) returns void
language plpgsql set search_path='' as $$
declare s record; payload jsonb; extra int;
begin
 for s in select v.*, e.name from public.crm_daily_shifts v join public.crm_employees e on v.employee_id=e.id
 where v.employee_id=emp and v.work_day=d order by v.start_time loop
  extra:=s.work_minutes-s.regular_minutes;
  payload:=jsonb_build_object('attendanceId',s.id,'vat',0,'pit',0,'overtimeFactor',s.overtime_factor,
   'materials','[]'::jsonb,'advances','[]'::jsonb,
   'labor',jsonb_build_array(jsonb_build_object('employeeId',emp,'name',s.name,'workDay',d,
   'days',s.regular_minutes::numeric/480,'dailyRate',s.daily_rate,'overtime',0,'overtimeRate',null,
   'overtimeEntries',case when extra=0 then '[]'::jsonb else jsonb_build_array(jsonb_build_object(
    'day',d,'hours',extra::numeric/60,'rate',null,'note',s.note)) end)));
  insert into public.crm_expense_sheets as t(id,order_id,expense_day,details) values(s.id,s.order_id,d,payload)
   on conflict(id) do update set order_id=excluded.order_id,expense_day=d,details=payload,revision=t.revision+1
   where t.details->>'attendanceId'=s.id::text and (t.details,t.order_id,t.expense_day) is distinct from (payload,s.order_id,d);
  if not found and not exists(select 1 from public.crm_expense_sheets where id=s.id and details->>'attendanceId'=s.id::text)
   then raise exception 'sheet conflict'; end if;
 end loop;
end $$;
create or replace function public.cc6_sync() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='DELETE' then
  delete from public.crm_expense_sheets where id=old.id and details->>'attendanceId'=old.id::text;
  perform public.cc6_refresh_day(old.employee_id,old.work_day); return old;
 end if;
 if tg_op='UPDATE' and (old.employee_id,old.work_day) is distinct from (new.employee_id,new.work_day)
 then perform public.cc6_refresh_day(old.employee_id,old.work_day); end if;
 perform public.cc6_refresh_day(new.employee_id,new.work_day);
 return new;
end $$;
create or replace function public.cc6_no_overlap() returns trigger language plpgsql set search_path='' as $$
declare a timestamp; b timestamp; f timestamp; x timestamp;
begin
 perform pg_advisory_xact_lock(61928,hashtext(new.employee_id::text));
 a:=new.work_day+new.start_time;
 b:=new.work_day+new.end_time+case when new.end_time<new.start_time then interval '1 day' else interval '0' end;
 f:=new.work_day+coalesce(new.shift_finish,new.end_time)+case when coalesce(new.shift_finish,new.end_time)<new.start_time then interval '1 day' else interval '0' end;
 x:=new.work_day+new.extra_start+case when new.extra_start<new.start_time then interval '1 day' else interval '0' end;
 if f<=a or (x is null and f<>b) or (x is not null and (x<f or x>=b or new.break_minutes<extract(epoch from x-f)/60 or new.break_minutes>=extract(epoch from x-a)/60))
 then raise exception 'invalid hours'; end if;
 if exists(select 1 from public.crm_attendance t where t.employee_id=new.employee_id and t.id<>new.id
 and t.work_day between new.work_day-1 and new.work_day+1 and t.work_day+t.start_time<b
 and t.work_day+t.end_time+case when t.end_time<t.start_time then interval '1 day' else interval '0' end>a)
 then raise exception 'overlap' using errcode='23P01'; end if;
 return new;
end $$;
revoke all on function public.cc6_refresh_day(uuid,date),public.cc6_sync(),public.cc6_no_overlap() from public,anon,authenticated;
grant execute on function public.cc6_refresh_day(uuid,date) to service_role;
do $install$
begin
 if to_regclass('public.crm_daily_shifts') is null then
  alter table public.crm_attendance add column if not exists shift_finish time, add column if not exists extra_start time;
  execute $view$
   create view public.crm_daily_shifts with(security_invoker=true) as
   with q as (select t.*,work_minutes-case when extra_start is null then 0 else
    mod((extract(epoch from end_time-extra_start)/60)::int+1440,1440) end normal
    from public.crm_attendance t)
   select q.*,least(normal,greatest(0,480-coalesce(sum(normal) over(partition by employee_id,work_day order by start_time,id rows between unbounded preceding and 1 preceding),0)))::int regular_minutes from q
  $view$;
  revoke all on public.crm_daily_shifts from public,anon,authenticated;
  grant select on public.crm_daily_shifts to service_role;
  drop trigger if exists crm_attendance_sync on public.crm_attendance;
  create trigger crm_attendance_sync after insert or update or delete on public.crm_attendance for each row execute function public.cc6_sync();
  create trigger cc6_no_overlap before insert or update on public.crm_attendance for each row execute function public.cc6_no_overlap();
 else
  perform shift_finish,extra_start,regular_minutes,work_minutes,daily_rate,overtime_factor from public.crm_daily_shifts limit 0;
 end if;
end $install$;
notify pgrst,'reload schema';
commit;
