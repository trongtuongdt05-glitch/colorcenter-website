import { planningTaxRate } from '../workspace-tax';
import { currentCrmUser } from '../../../lib/crm-auth';
import { crmDateRange } from '../date-range';
import { allRows } from '../data';
import { expenseProjectTotals } from '../expense-projects';
import { paymentSourceNames, materialAdvanceTotals, materialAmount, overtimeEntryAmount, overtimeHourlyRate, overtimeHours, sheetTotals, wage, type ExpenseSheet } from '../expense-sheet-model';
import { profiles, projectFinancials, customerColumns, customerRows, dateLabel, expenseAmounts, vietnamDay, type Expense, type Order, type Payment } from '../model';
import { workbook, workbookSheets } from './workbook';

const headers = {'Cache-Control':'private, no-store'};
const date = (day?: string | null) => day ? dateLabel(day) : '';

export async function GET(request: Request) {
  const actor = await currentCrmUser();
  if (!actor) return new Response('Vui lòng đăng nhập CRM.', {status:401, headers});
  if (actor.role === 'staff') return new Response('Bạn không có quyền xuất dữ liệu.', {status:403, headers});
  const params = new URL(request.url).searchParams;
  const type = params.get('type');
  const id = params.get('order');
  const range = crmDateRange(params.get('from'),params.get('to'));
  if (range.error) return new Response(range.error, {status:400, headers});
  if (id !== null && !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id))
    return new Response('Mã dự án không hợp lệ.', {status:400, headers});
  try {
    const filters: Record<string,string> = id ? {id:'eq.' + id} : {};
    const orders = await allRows<Order>('crm_orders', filters);
    if (id && !orders.length) return new Response('Không tìm thấy dự án.', {status:404, headers});
    let file: Buffer;
    let filename = 'KhachHang';
    if (type === 'labor' || type === 'materials') {
      const sheetId = params.get('sheet');
      if (!id || !sheetId || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(sheetId))
        return new Response('Thiếu mã phiếu chi hợp lệ.', {status:400,headers});
      const [sheet] = await allRows<ExpenseSheet>('crm_expense_sheets',{id:'eq.' + sheetId,order_id:'eq.' + id});
      if (!sheet) return new Response('Không tìm thấy phiếu chi.', {status:404,headers});
      const {labor,overtimeFactor,pit} = sheet.details;
      const totals = sheetTotals(sheet.details);
      if (type === 'materials') {
        const fund = materialAdvanceTotals(sheet.details);
        filename = 'PhieuChiVatTu';
        file = workbookSheets([
          {name:'Vật tư',rows:[['Dự án','Ngày','Hạng mục','Số lượng','Đơn giá','Thành tiền'],
            ...sheet.details.materials.map(item=>[orders[0].title,date(sheet.expense_day),item.item,item.quantity,item.unitPrice,materialAmount(item)])]},
          {name:'Tạm ứng vật tư',rows:[['Ngày','Người tạm ứng','Số tiền','Ghi chú'],
            ...sheet.details.advances.filter(row=>row.scope === 'material').map(row=>[date(row.day),row.recipient ?? '',row.amount,row.note])]},
          {name:'Tổng hợp',rows:[['Khoản mục','Giá trị'],['Trước VAT',totals.material],['VAT (%)',sheet.details.vat],
            ['Sau VAT',totals.material+totals.vat],['Tạm ứng vật tư',fund.advance],['Tồn quỹ vật tư',fund.balance]]},
        ]);
      } else {
      filename = 'PhieuChiNhanCong';
      file = workbookSheets([
        {name:'Nhân công',rows:[['Dự án','Nhân công','Ngày thi công','Ngày công','Đơn giá công','Tiền công','Giờ tăng ca','Tiền tăng ca','Thu nhập trước thuế'],
          ...labor.map(row=>{
            const pay=wage(row,overtimeFactor);
            return [orders[0].title,row.name,date(row.workDay ?? sheet.expense_day),row.days,row.dailyRate,pay.base,overtimeHours(row),pay.extra,pay.gross];
          })]},
        {name:'Tăng ca',rows:[['Nhân công','Ngày tăng ca','Bắt đầu','Kết thúc','Số giờ','Đơn giá giờ','Thành tiền','Ghi chú'],
          ...labor.flatMap(row=>row.overtimeEntries?.map(entry=>[
            row.name,date(entry.day),entry.start ?? '',entry.end ?? '',entry.hours,entry.rate ?? overtimeHourlyRate(row,overtimeFactor),overtimeEntryAmount(entry,row,overtimeFactor),entry.note,
          ]) ?? (row.overtime > 0 ? [[row.name,'','','',overtimeHours(row),overtimeHourlyRate(row,overtimeFactor),wage(row,overtimeFactor).extra,'Tăng ca tổng hợp từ phiếu cũ']] : []))]},
        {name:'Phụ cấp',rows:[['Nhân công','Nội dung','Số tiền'],...labor.flatMap(row=>(row.allowances ?? []).map(item=>[row.name,item.description,item.amount]))]},
        {name:'Tổng hợp',rows:[['Nội dung','Giá trị'],['Thu nhập trước TNCN',totals.labor],['TNCN (%)',pit],['Thuế giữ lại',totals.pit],['Thu nhập sau TNCN',totals.labor-totals.pit]]},
      ]);
      }
    } else if (type === 'projects' || type === 'expenses') {
      const related: Record<string,string> = id ? {order_id:'eq.' + id} : {};
      const [allSheets,allExpenses,payments] = await Promise.all([
        allRows<ExpenseSheet>('crm_expense_sheets', related),
        allRows<Expense>('crm_expenses', related),
        type === 'projects' ? allRows<Payment>('crm_payments', related) : [],
      ]);
      const sheets = type === 'expenses' ? allSheets.filter(sheet=>range.includes(sheet.expense_day)) : allSheets;
      const expenses = type === 'expenses' ? allExpenses.filter(expense=>range.includes(expense.expense_day)) : allExpenses;
      const totals = expenseProjectTotals(sheets, expenses);
      const names = new Map(orders.map(order => [order.id,order.title]));
      const name = (orderId:string) => names.get(orderId) ?? orderId;
      const expenseTabs = [
        {name:'Phiếu chi', rows:[['Mã phiếu','Dự án','Ngày','Vật tư','VAT','Nhân công','TNCN','Tổng chi','Tạm ứng','Tồn quỹ','Nguồn chi','Nhân viên thanh toán','Loại chứng từ'],
          ...sheets.map(sheet => {
            const value = sheetTotals(sheet.details);
            return [sheet.id,name(sheet.order_id),date(sheet.expense_day),value.material,value.vat,value.labor,value.pit,value.spent,value.advance,value.balance,sheet.details.payment ? paymentSourceNames[sheet.details.payment.source] : '',sheet.details.payment?.employeeName ?? '',sheet.details.attendanceId ? 'Chấm công' : 'Phiếu nhập tay'];
          })]},
        {name:'Vật tư', rows:[['Mã phiếu','Dự án','Ngày','Vật tư','Số lượng','Đơn giá','Thành tiền'],
          ...sheets.flatMap(sheet => sheet.details.materials.map(row=>[sheet.id,name(sheet.order_id),date(sheet.expense_day),row.item,row.quantity,row.unitPrice,materialAmount(row)]))]},
        {name:'Nhân công', rows:[['Mã phiếu','Dự án','Ngày','Nhân viên','Ngày công','Đơn giá công','Giờ tăng ca','Tiền tăng ca','Tổng lương'],
          ...sheets.flatMap(sheet=>sheet.details.labor.map(row=>[sheet.id,name(sheet.order_id),date(sheet.expense_day),row.name,row.days,row.dailyRate,overtimeHours(row),wage(row,sheet.details.overtimeFactor).extra,wage(row,sheet.details.overtimeFactor).gross]))]},
        {name:'Tạm ứng', rows:[['Mã phiếu','Dự án','Ngày tạm ứng','Tên người tạm ứng','Số tiền','Ghi chú'],
          ...sheets.flatMap(sheet=>sheet.details.advances.map(row=>[sheet.id,name(sheet.order_id),date(row.day),row.recipient ?? '',row.amount,row.note]))]},
        {name:'Chi phí lịch sử', rows:[['Dự án','Ngày','Ghi chú','Chi phí'],
          ...expenses.map(expense=>[name(expense.order_id),date(expense.expense_day),expense.note ?? '',expenseAmounts(expense).net])]},
      ];
      if (type === 'expenses') {
        filename = 'SoChi';
        file = workbookSheets([{name:'Tổng hợp sổ chi',rows:[['Mã dự án','Dự án','Đã chi','Đã tạm ứng','Tồn quỹ','Số chứng từ chi'],
          ...orders.filter(order=>!range.active || id || totals.has(order.id)).map(order=>{
            const value = totals.get(order.id);
            return [order.order_code ?? '',order.title,value?.spent ?? 0,value?.advance ?? 0,value?.balance ?? 0,value?.count ?? 0];
          })]}, ...expenseTabs]);
      } else {
        filename = 'DuAn';
        const term = (params.get('q') ?? '').trim().toLocaleLowerCase('vi');
        const status = params.get('status');
        const matching = orders.filter(order => (id || range.includes(order.closed_day)) && (!status || status === order.status) &&
          (!term || [order.customer,order.title,order.phone,order.order_code ?? ''].some(value=>value.toLocaleLowerCase('vi').includes(term))))
          .sort((a,b)=>b.closed_day.localeCompare(a.closed_day));
        const paid = new Map<string,number>();
        for (const payment of payments) paid.set(payment.order_id,(paid.get(payment.order_id) ?? 0) + payment.amount);
        file = workbookSheets([{name:'Dự án', rows:[['Mã dự án','Tên dự án','Khách hàng','SĐT','Địa chỉ','Tiến độ','Bắt đầu thi công','Kết thúc thi công','Hạn bảo hành','Giá trị trước thuế','Đã thu','Đã chi','Còn phải thu','Chênh lệch thu và chi phí ghi nhận','Lãi trước hoa hồng','Hoa hồng dự kiến','Lãi dự kiến trước thuế','Dự phòng thuế nội bộ','Lãi dự kiến sau thuế'],
          ...matching.map(order=>{
            const received = paid.get(order.id) ?? 0;
            const spent = totals.get(order.id)?.spent ?? 0;
            const {profit,tax,cash,after,commission,beforeCommission}=projectFinancials(order,received,spent,planningTaxRate());
            return [order.order_code ?? '',order.title,order.customer,order.phone,order.address,order.status,date(order.install_day),date(order.install_end_day),date(order.warranty_until),order.amount,received,spent,Math.max(0,order.amount-received),cash,beforeCommission,commission,profit,tax ?? "Chưa cấu hình",after ?? "Chưa cấu hình"];
          })]}, ...(id ? [{name:'Khoản thu', rows:[['Ngày','Ghi chú','Số tiền'],
            ...payments.map(payment=>[date(payment.paid_day),payment.note ?? '',payment.amount])]}, ...expenseTabs] : [])]);
      }
    } else {
      file=workbookSheets([{name:'Hồ sơ',rows:[['Khách hàng','SĐT','Số dự án','Tổng giá trị'],...profiles(orders).map(p=>[p.names,p.jobs[0].phone,p.jobs.length,p.total])]},
      {name:'Lịch sử',rows:[['Khách hàng','Công trình','SĐT','Ngày chốt','Giá trị','Địa chỉ','Hạn bảo hành','Ghi chú','Nguồn'],...orders.map(o=>[o.customer,o.title,o.phone,date(o.closed_day),o.amount,o.address,date(o.warranty_until),o.notes,o.source??(o.lead_id?'Website':'')])]}]);
    }
    return new Response(new Uint8Array(file), {headers:{...headers,
      'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition':`attachment; filename="ColorCenter-${filename}-${vietnamDay(new Date())}.xlsx"`,
    }});
  } catch {
    return new Response('Chưa xuất được dữ liệu. Vui lòng thử lại.', {status:500, headers});
  }
}
