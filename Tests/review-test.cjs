const {balances,overlaps,filter}=require('./doi-soat/checks.js')
const assert=require('node:assert/strict')
const row=(work_day,start_time,end_time,employee_id='x')=>({work_day,start_time,end_time,employee_id})
const shifts=[row('2026-11-30','23:00','02:00'),row('2026-12-01','01:00','04:00'),row('2026-12-01','04:00','08:00'),row('2026-12-01','00:00','03:00','y')]
assert.deepEqual(overlaps(shifts,'2026-12-01'),[shifts[1]])
const entries=['advance','return','spend','personal'].map((kind,i)=>({kind,employee_id:'x',amount:[5000,500,3500,200][i]}))
assert.equal(balances(entries).get('x'),1000)
const sample=[{level:0,group:'fund',name:'Nguyễn',title:'Âm quỹ',ref:'ABC'}]
assert.equal(filter(sample,'fund','0','nguyễn').length,1)
assert.equal(filter(sample,'fund','1','abc').length,0)
assert.equal(filter(sample,'time','','').length,0)
console.log('PASS')
