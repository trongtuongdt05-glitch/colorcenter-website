import type {report} from './model'
import {labels} from './model'
import {dateLabel} from '../model'
export function tables(r:ReturnType<typeof report>){
 return [
 {name:'Công nợ và lãi',rows:[['Dự án','Giá trị chốt','VAT bổ sung','Đã thu','Còn thu (+) / dư (−)','Hạn thu','Chi phí ròng','Lãi lũy kế','Lãi trong kỳ','ID'],...r.projects.map(p=>[p.name,p.value,p.vat,p.paid,p.due,p.late?'Quá hạn':'—',p.cost,p.profit,p.delta,p.id])]},
 {name:'Sổ quỹ',rows:[['Ngày','Nội dung','Biến động'],...r.cash.map(c=>[dateLabel(c.day),c.label,c.amount])]},
 {name:'Chi hộ',rows:[['Nhân viên','Dự án','Chi hộ','Đã hoàn','Còn hoàn','Mã phiếu'],...r.personal.map(p=>[p.name,p.project,p.amount,p.returned,p.amount-p.returned,p.id])]},
 {name:'Nhật ký',rows:[['Ngày','Loại','Chứng từ','Ghi chú','Số tiền','Liên kết','ID'],...r.entries.map(e=>[dateLabel(e.day),labels[e.kind],e.ref,e.note,e.reversal?-e.amount:e.amount,e.project??e.sheet??'',e.id])]}]
}
