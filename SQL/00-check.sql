-- Read-only inventory. Missing daily shifts and Phase 5 tables can be installed next.
select n as object_name,case when to_regclass('public.'||n) is not null then 'OK'
when n='crm_daily_shifts' then 'Install phase6-shifts'
when n='cc_finance' then 'Install colorc-finance'
when n='cc_pay_events' then 'Install colorc-pay'
else 'Missing prerequisite' end as status
from unnest(array['crm_orders','crm_employees','crm_materials','crm_expense_sheets','crm_expenses','crm_payments','crm_attendance','crm_employee_cash_returns','crm_employee_wallet_balances','crm_daily_shifts','cc_pay_events','cc_finance']) n;
