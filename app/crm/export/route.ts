import { currentCrmUser } from '../../../lib/crm-auth';
import { allRows } from '../data';
import { customerColumns, customerRows, vietnamDay, type Order } from '../model';
import { workbook } from './workbook';

export async function GET() {
  const headers = {'Cache-Control':'private, no-store'};
  const actor = await currentCrmUser();
  if (!actor) return new Response('Vui lòng đăng nhập CRM.', {status:401, headers});
  if (actor.role === 'staff') return new Response('Bạn không có quyền xuất dữ liệu.', {status:403, headers});
  try {
    const orders = await allRows<Order>('crm_orders');
    const file = workbook([[customerColumns[0], 'Địa chỉ', ...customerColumns.slice(1)],
      ...customerRows(orders).map(({cells, address}) => [cells[0], address ?? '', ...cells.slice(1)])]);
    return new Response(new Uint8Array(file), {headers:{
      ...headers,
      'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition':`attachment; filename="ColorCenter-KhachHang-${vietnamDay(new Date())}.xlsx"`,
    }});
  } catch {
    return new Response('Chưa xuất được danh sách. Vui lòng thử lại.', {status:500, headers});
  }
}
