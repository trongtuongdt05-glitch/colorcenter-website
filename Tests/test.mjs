import {PGlite} from '@electric-sql/pglite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
const emp="'00000000-0000-4000-8000-000000000001'"
await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
create table crm_employees(id uuid primary key);insert into crm_employees values(${emp});
create table crm_attendance(work_day date, employee_id uuid,regular_minutes int,work_minutes int,daily_rate bigint,overtime_factor numeric);
create view crm_daily_shifts as select * from crm_attendance;
grant select,update,insert,delete on crm_attendance,crm_daily_shifts to service_role;`)
const sql=fs.readFileSync('SQL/colorc-pay.sql','utf8')
await db.exec(sql);await db.exec(sql)
await db.exec('set role service_role')
const shift="insert into crm_attendance values('2026-12-12',"+emp+",480,540,400000,1.5)"
await db.exec(shift)
const add=(k,a=0)=>db.exec(`insert into cc_pay_events(id,period,employee,actor,kind,amount,memo) values(gen_random_uuid(),'2026-12-01',${a?emp:'null'},gen_random_uuid(),'${k}',${a},'test')`)
const due=async()=>Number((await db.query('select due from cc_pay_month')).rows[0].due)
assert.equal(await due(),475000)
await add('bonus',25000);await add('allowance',10000);await add('advance',100000);await add('pit',5000);await add('deduct',5000);await add('pay',150000)
assert.equal(await due(),250000)
await assert.rejects(add('lock'),/unsettled/)
await assert.rejects(add('pay',250001),/exceeds/)
await add('pay',250000);assert.equal(await due(),0)
await add('lock');await assert.rejects(add('bonus',1),/invalid state/)
for(const s of [shift,'delete from crm_attendance',"update crm_attendance set work_day='2027-01-01'"])await assert.rejects(db.exec(s),/period locked/)
await add('open');await add('bonus',12);assert.equal(await due(),12)
await db.exec('set role anon');await assert.rejects(db.query('select * from cc_pay_month'),/permission denied/)
console.log('PASS')
