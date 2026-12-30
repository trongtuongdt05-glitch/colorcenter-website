import assert from 'node:assert/strict'
import {wages,summary} from '../app/arp/pay-model.ts'
const events=[{kind:'shift',approved:true,qty:8,overtime:2,ot_rate:50000,amount:360000,allowance:20000},{kind:'shift',approved:false,qty:3,overtime:0,amount:0},{kind:'order',amount:2000000},{kind:'receipt',amount:900000},{kind:'stockin',amount:800000},{kind:'stockout',amount:300000},{kind:'expense',amount:100000}]
const changes=[{kind:'bonus',amount:100000},{kind:'extra',amount:25000},{kind:'advance',amount:50000},{kind:'deduct',amount:15000},{kind:'bonus',amount:50000,voided:true}]
assert.deepEqual(wages(events,changes),{hours:8,overtime:2,base:240000,ot:100000,allowance:20000,extra:25000,bonus:100000,advance:50000,deduct:15000,net:420000})
assert.deepEqual(summary(events,changes),[2000000,900000,300000,100000,360000,125000,1115000])
console.log('V6 calculation tests OK')
