-- Run after crm-operations.sql, which defines the attendance sync function.
begin;
drop trigger if exists crm_attendance_sync on public.crm_attendance;
create trigger crm_attendance_sync
after insert or update or delete on public.crm_attendance
for each row execute function public.crm_sync_attendance_sheet();

-- Reuse the normal sync for missing or out-of-date links. The shift ID
-- is also the receipt ID, so reruns cannot create duplicate expenses.
update public.crm_attendance as a
set note = a.note
where not exists (
  select 1
  from public.crm_expense_sheets as s
  where s.id = a.id
    and s.order_id = a.order_id
    and s.expense_day = a.work_day
    and s.details->>'attendanceId' = a.id::text
);
commit;
