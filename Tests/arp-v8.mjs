import assert from 'node:assert/strict'
import {clockHours,rates,grouped,parseDate,displayDate,stamp} from '../app/arp/clock.ts'
assert.deepEqual(rates(400000),{rate:50000,ot_rate:75000})
assert.equal(rates(400001).ot_rate,75000.1875)
assert.deepEqual(clockHours('08:00','19:00',60,120),{qty:8,overtime:2})
assert.equal(clockHours('18:00','08:00',0,0),null)
assert.equal(clockHours('08:00','09:00',30,45),null)
assert.equal(stamp('2026-12-29T17:05:00Z'),'30/12/2026 00:05')
assert.equal(stamp('2026-12-30T11:30:00Z'),'30/12/2026 18:30')
assert.equal(parseDate('31/02/2026'),'')
assert.equal(parseDate('29/02/2028'),'2028-02-29')
assert.equal(displayDate('2026-01-03'),'03/01/2026')
assert.equal(grouped('-1234567.25'),'-1,234,567.25')
console.log('V8 OK')
