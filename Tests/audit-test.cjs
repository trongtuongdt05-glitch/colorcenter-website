const assert=require('node:assert/strict')
const {reconcile}=require('./luong/audit.js')
const shift={id:'s',order_id:'o',work_day:'2026-12-01',employee_id:'n',regular_minutes:480,work_minutes:480,daily_rate:400000,overtime_factor:1.5}
const sheet={order_id:'o',expense_day:shift.work_day,details:{overtimeFactor:1.5,attendanceId:'s',materials:[],labor:[{days:1,dailyRate:400000,overtime:0}],advances:[],vat:0,pit:0}}
assert.equal(reconcile([shift],[sheet]).length,0)
assert.equal(reconcile([shift],[])[0].reason,'Thiếu phiếu')
assert.equal(reconcile([shift],[sheet,sheet])[0].reason,'Trùng phiếu')
assert.equal(reconcile([shift],[{...sheet,order_id:'p'}])[0].reason,'Sai công trình')
assert.equal(reconcile([shift],[{...sheet,expense_day:'2026-12-02'}])[0].reason,'Sai ngày')
assert.equal(reconcile([{...shift,daily_rate:500000}],[sheet])[0].reason,'Lệch chi phí')
assert.equal(reconcile([],[sheet]).length,1)
console.log('audit PASS')
