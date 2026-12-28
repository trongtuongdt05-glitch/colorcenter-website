import {currentCrmUser} from '../../../../lib/crm-auth'
import {workbookSheets} from '../../export/workbook'
import {dateLabel} from '../../model'
import {review,filter,groups,levels} from '../checks'
export async function GET(request:Request){
 const user=await currentCrmUser()
 if(!user||user.role==='staff')return new Response(null,{status:403})
 const q=new URL(request.url).searchParams
 const {month,missing,issues}=await review(q.get('month')||'')
 if(missing.length)return new Response('Thiếu dữ liệu. Hãy tải lại trang đối soát.',{status:503})
 const rows=filter(issues,q.get('group')||'',q.get('level')||'',(q.get('q')||'').slice(0,100))
 const file=workbookSheets([{name:'Đối soát '+month,rows:[['Mức','Nhóm','Ngày hoặc mốc','Hồ sơ','Nội dung','Số tiền hoặc chênh lệch','Mã tham chiếu','Đường dẫn CRM'],...rows.map(r=>[levels[r.level],groups[r.group],dateLabel(r.day),r.name,r.title,r.amount??'',r.ref,r.href])]}])
 return new Response(new Uint8Array(file),{headers:{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':'attachment; filename="ColorC-Review-'+month+'.xlsx"','Cache-Control':'private, no-store'}})
}
