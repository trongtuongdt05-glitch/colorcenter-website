import {currentCrmUser} from '../../../../lib/crm-auth'
import {load,period} from '../data'
import {tables} from '../tables'
import {workbookSheets} from '../../export/workbook'
export async function GET(req:Request){
 const user=await currentCrmUser()
 if(!user||user.role==='staff')return new Response(null,{status:403})
 const {key,start,end}=period(new URL(req.url).searchParams.get('period')??undefined)
 const data=await load(key)
 const file=workbookSheets([{name:'Tổng hợp',rows:[['Kỳ '+start+' – '+end,'Giá trị'],...Object.entries(data.summary).map(([k,v])=>[k,v??'Chưa cấu hình']),['Tỷ lệ dự phòng',data.rate===null?'Chưa cấu hình':data.rate+'%']]},...tables(data)])
 return new Response(new Uint8Array(file),{headers:{'Cache-Control':'private, no-store','Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':'attachment; filename="ColorC-'+key+'.xlsx"'}})
}
