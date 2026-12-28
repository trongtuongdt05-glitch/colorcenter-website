import {currentCrmUser} from '../../../../lib/crm-auth'
import {workbookSheets} from '../../export/workbook'
import {loadPay,monthOf,kinds,labels} from '../data'
export async function GET(req:Request){
 const user=await currentCrmUser()
 if(!user||user.role==='staff')return new Response(null,{status:403})
 const month=monthOf(new URL(req.url).searchParams.get('month')??undefined)
 const {rows,names,events,locked}=await loadPay(month)
 const keys=Object.keys(labels) as (keyof typeof labels)[]
 const file=workbookSheets([{name:'Lương '+month,rows:[['Nhân viên',...Object.values(labels),'Kỳ'],...rows.map(r=>[names.get(r.employee)??r.employee,...keys.map(k=>r[k]),locked?'Đã khóa':'Tạm tính'])]},
 {name:'Lịch sử',rows:[['Thời gian UTC','Nhân viên','Loại','Số tiền','Chứng từ','ID người ghi'],...events.map(e=>[e.created_at,names.get(e.employee??'')??'',kinds[e.kind],e.amount,e.memo,e.actor])]}])
 return new Response(new Uint8Array(file),{headers:{'Cache-Control':'private, no-store','Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':'attachment; filename="ColorC-'+month+'.xlsx"'}})
}
