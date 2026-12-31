import assert from "node:assert/strict"
import {pct,split,margin} from "../app/arp/margin.ts"
import {wages,breakdown} from "../app/arp/pay-model.ts"
import {stamp,grouped,displayDate} from "../app/arp/clock.ts"
const m={sales:50000000,paid:42000000,direct:3000000,labor:4000000,material:21000000,gross:0}
assert.equal(margin(m).limit,14000000)
assert.equal(margin({...m,paid:90000000}).limit,22000000)
assert.equal(margin({...m,paid:1}).limit,0)
const pool=pct(margin(m).limit-2000000,20),lead=pct(pool,40)
assert.deepEqual([lead,...split(pool-lead,[36,24])],[960000,864000,576000])
assert.equal(split(1000001,[8.5,1,10]).reduce((a,b)=>a+b),1000001)
assert.equal(margin({...m,gross:pool}).after,19600000)
const cs=[{kind:"bonus",award_id:"x",amount:lead},{kind:"deduct",award_id:"x",amount:pct(lead,10)},{kind:"deduct",salary_tax:true,amount:50000},{kind:"deduct",salary_tax:true,amount:30000,voided:true}]
assert.deepEqual(breakdown(cs),{commission:960000,pit:96000,salaryPit:50000})
assert.equal(wages([],cs).net,814000)
assert.equal(grouped("12500000"),"12,500,000")
assert.equal(displayDate("2026-12-31"),"31/12/2026")
assert(stamp("2026-12-31T12:45:00Z").includes("19:45"))
console.log("V10 OK")
