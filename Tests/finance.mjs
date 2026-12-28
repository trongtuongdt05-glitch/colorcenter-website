import {PGlite} from '@electric-sql/pglite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
const sheet="'00000000-0000-4000-8000-000000000001'"
await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
create table crm_orders(id uuid primary key);
create table crm_expense_sheets(id uuid primary key,details jsonb,order_id uuid,expense_day date);
insert into crm_expense_sheets(id,details) values(${sheet},'{"materials":[{"quantity":2,"unitPrice":500}],"vat":8,"payment":{"source":"employee","amount":1080}}');
grant select,update on crm_expense_sheets to service_role;`)
const sql=fs.readFileSync('SQL/colorc-finance.sql','utf8')
await db.exec(sql);await db.exec(sql)
await db.exec('set role service_role')
const add=(k,a,ref,rev='null')=>db.exec(`insert into cc_finance(id,day,actor,kind,amount,ref,note,sheet,reversal) values(gen_random_uuid(),current_date,gen_random_uuid(),'${k}',${a},'${ref}','test',${sheet},${rev})`)
await add('vatIn',80,'VAT')
await assert.rejects(add('vatIn',1,'ex'),/above limit/)
await add('refund',500,'R1')
await assert.rejects(add('refund',100,'r1'),/duplicate/)
await add('refund',580,'R2')
await assert.rejects(add('refund',1,'R3'),/above limit/)
await assert.rejects(db.exec("update crm_expense_sheets set details='{}'"),/reverse finance/)
const rev="(select id from cc_finance where ref='R1' and reversal is null)"
await assert.rejects(add('refund',501,'R1',rev),/invalid reversal/)
await add('refund',500,'R1',rev)
await assert.rejects(add('refund',500,'R1',rev),/duplicate/)
await add('refund',500,'R4')
await db.exec('set role authenticated');await assert.rejects(db.query('select * from cc_finance'),/permission denied/)
console.log('SQL PASS')
