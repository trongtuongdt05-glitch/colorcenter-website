-- Prerequisites: crm-expense-sheets.sql, crm-operations.sql and crm-employee-wallets.sql.
begin;
-- Existing receipts start outside inventory tracking so current physical counts
-- are never reduced retroactively or increased when an old receipt is deleted.
alter table public.crm_expense_sheets
  add column if not exists inventory_tracked boolean not null default false;
alter table public.crm_expense_sheets alter column inventory_tracked set default true;

create or replace function public.crm_sync_material_stock()
returns trigger language plpgsql set search_path = '' as $$
declare
  previous_lines jsonb := '[]'::jsonb;
  next_lines jsonb := '[]'::jsonb;
  change record;
  remaining numeric;
  archived timestamptz;
begin
  if tg_op <> 'INSERT' then
    if old.inventory_tracked then
      previous_lines := coalesce(old.details->'materials','[]'::jsonb);
    end if;
  end if;
  if tg_op <> 'DELETE' then
    if new.inventory_tracked then
      next_lines := coalesce(new.details->'materials','[]'::jsonb);
    end if;
  end if;
  if previous_lines = next_lines then return null; end if;

  for change in
    select id, sum(qty) as delta
    from (
      select (line->>'materialId')::uuid as id, (line->>'quantity')::numeric(15,3) as qty
      from jsonb_array_elements(next_lines) as line
      where nullif(line->>'materialId','') is not null
      union all
      select (line->>'materialId')::uuid, -(line->>'quantity')::numeric(15,3)
      from jsonb_array_elements(previous_lines) as line
      where nullif(line->>'materialId','') is not null
    ) as movements
    group by id
    having sum(qty) <> 0
    order by id
  loop
    -- Lock inventory rows in a common order. Stock and document changes commit together.
    select stock, archived_at into remaining, archived
      from public.crm_materials where id = change.id for update;
    if not found or (archived is not null and change.delta > 0) then
      raise exception 'Material unavailable' using errcode = 'CC001';
    end if;
    if remaining < change.delta then
      raise exception 'Insufficient stock' using errcode = 'CC002';
    end if;
    update public.crm_materials set stock = stock - change.delta where id = change.id;
  end loop;
  return null;
end;
$$;

revoke all on function public.crm_sync_material_stock() from public, anon, authenticated;
drop trigger if exists crm_material_stock_sync on public.crm_expense_sheets;
create trigger crm_material_stock_sync
after insert or update of details, inventory_tracked or delete on public.crm_expense_sheets
for each row execute function public.crm_sync_material_stock();
notify pgrst, 'reload schema';
commit;
