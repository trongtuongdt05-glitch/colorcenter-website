import {AttendanceDesk} from './attendance-desk';
import {MonthPay} from './month-pay';
import {ShiftPicker} from './shift-picker';
import './shift.css';
import type { CSSProperties } from 'react';
import { crmDateRange } from './date-range';
import { DateRangeFields } from './date-range-fields';
import { LaborPrintButton } from './labor-print-button';
import { defaultSheet } from './expense-sheet-model';
import { ActionIcon } from './action-icon';
import { attendancePay } from './operations-model';
import { sheetMoney } from './expense-sheet-model';
import { AttendanceDialog } from './attendance-dialog';
import Link from 'next/link';
import { allRows } from './data';
import { MoneyField } from './fields';
import { CatalogRemove } from './catalog-remove';
import { archiveEmployee, archiveMaterial, saveAttendance, saveEmployee, saveMaterial } from './operations-actions';
import type { Attendance, Employee, StockMaterial } from './operations-model';
import { currency, dateLabel, parseDisplayDate, type Order } from './model';

export function EmployeeList({employees,editing,archived=false}: {employees:Employee[];editing?:string;archived?:boolean}) {
  const row = employees.find(item=>item.id === editing);
  return <div className="crm-catalog crm-stack">
    {!archived && <section className="crm-card crm-catalog-editor">
    <h2>{row ? 'Sửa nhân viên' : 'Thêm nhân viên'}</h2>
    <form className="crm-fields" action={saveEmployee} key={row?.id ?? 'new'}>
      <input type="hidden" name="id" value={row?.id ?? ''}/>
      <label>Họ tên<input name="name" maxLength={100} required defaultValue={row?.name}/></label>
      <label>Số điện thoại<input name="phone" type="tel" maxLength={32} defaultValue={row?.phone}/></label>
      <MoneyField label="Đơn giá công (đ)" name="daily_rate" initial={row?.daily_rate ?? 0}/>
      <div className="crm-full crm-action-group"><button className="button">Lưu nhân viên</button>{row && <Link href="/crm?tab=employees">Thêm mới</Link>}</div>
    </form>
    </section>}
    <section className="crm-card crm-catalog-list">
      <div className="crm-toolbar"><div><h2>Danh sách nhân viên</h2><p>{archived ? 'Đã lưu trữ' : 'Đang sử dụng'}</p></div>
        <Link className="button compact outline" href={archived ? '/crm?tab=employees' : '/crm?tab=employees&archived=1'}>{archived ? 'Đang sử dụng' : 'Đã lưu trữ'}</Link>
      </div>
    <div className="crm-table"><table><thead><tr><th>Mã NV</th><th>Họ tên</th><th>Điện thoại</th><th>Đơn giá công</th><th/></tr></thead><tbody>
      {employees.map(item=><tr key={item.id}><td data-label="Mã NV"><span className="crm-catalog-code">{item.code}</span></td><td data-label="Họ tên"><strong>{item.name}</strong></td><td data-label="Điện thoại">{item.phone || '—'}</td><td data-label="Đơn giá công">{currency(item.daily_rate)}</td><td data-label="Thao tác"><div className="crm-action-group crm-catalog-actions"><Link className="button compact outline" href={`/crm?tab=fund&employee=${item.id}`}>Sổ quỹ</Link>
          {!archived && <Link className="crm-expense-icon" aria-label="Sửa nhân viên" title="Sửa nhân viên" href={`/crm?tab=employees&edit=${item.id}`}><ActionIcon kind="edit"/></Link>}
          <form action={archiveEmployee}><input type="hidden" name="id" value={item.id}/>
            {archived ? <><input type="hidden" name="restore" value="1"/><button className="button compact outline">Khôi phục</button></> : <CatalogRemove name={item.name}/>}
          </form>
        </div></td></tr>)}
    </tbody></table></div>
    {!employees.length && <p>Chưa có nhân viên.</p>}
  </section></div>;
}
export function MaterialList({materials,editing,archived=false}: {materials:StockMaterial[];editing?:string;archived?:boolean}) {
  const row = materials.find(item=>item.id === editing);
  return <div className="crm-catalog crm-stack">
    {!archived && <section className="crm-card crm-catalog-editor">
    <h2>{row ? 'Sửa vật tư' : 'Thêm vật tư'}</h2>
    <form className="crm-fields" action={saveMaterial} key={row?.id ?? 'new'}>
      <input type="hidden" name="id" value={row?.id ?? ''}/>
      <label>Tên vật tư<input name="name" maxLength={140} required defaultValue={row?.name}/></label>
      <label>Đơn vị<input name="unit" maxLength={30} required placeholder="Ví dụ: tấm, m², bộ" defaultValue={row?.unit}/></label>
      <input type="hidden" name="initial_stock" value={row?.stock??0}/>
      <label>Số lượng trong kho<input name="stock" required type="number" min="0" step=".001" defaultValue={row?.stock ?? 0}/></label>
      <MoneyField label="Đơn giá (đ)" name="unit_price" initial={row?.unit_price ?? 0}/>
      <div className="crm-full crm-action-group"><button className="button">Lưu vật tư</button>{row && <Link href="/crm?tab=materials">Thêm mới</Link>}</div>
    </form>
    </section>}
    <section className="crm-card crm-catalog-list">
      <div className="crm-toolbar"><div><h2>Danh mục kho</h2><p>{archived ? 'Đã lưu trữ' : 'Đang sử dụng'}</p></div>
        <Link className="button compact outline" href={archived ? '/crm?tab=materials' : '/crm?tab=materials&archived=1'}>{archived ? 'Đang sử dụng' : 'Đã lưu trữ'}</Link>
      </div>
    <div className="crm-table"><table><thead><tr><th>Mã vật tư</th><th>Tên vật tư</th><th>Tồn kho</th><th>Đơn giá</th><th/></tr></thead><tbody>
      {materials.map(item=><tr key={item.id}><td data-label="Mã vật tư"><span className="crm-catalog-code">{item.code}</span></td><td data-label="Vật tư"><strong>{item.name}</strong></td><td data-label="Tồn kho"><span className={item.stock<=5?"cc-low":""}>{item.stock} {item.unit}</span></td><td data-label="Đơn giá">{currency(item.unit_price)}</td><td data-label="Thao tác"><div className="crm-action-group crm-catalog-actions">
          {!archived && <Link className="crm-expense-icon" aria-label="Sửa vật tư" title="Sửa vật tư" href={`/crm?tab=materials&edit=${item.id}`}><ActionIcon kind="edit"/></Link>}
          <form action={archiveMaterial}><input type="hidden" name="id" value={item.id}/>
            {archived ? <><input type="hidden" name="restore" value="1"/><button className="button compact outline">Khôi phục</button></> : <CatalogRemove name={item.name}/>}
          </form>
        </div></td></tr>)}
    </tbody></table></div>
    {!materials.length && <p>Chưa có vật tư trong danh mục.</p>}
  </section></div>;
}
export async function AttendanceList({employees,orders,today,editing,day,staff,open,period,from,to}: {
  employees:Employee[];orders:Pick<Order,'id'|'title'>[];today:string;editing?:string;day?:string;period?:string;from?:string;to?:string;staff?:boolean;open?:boolean;
}) {
  const own = staff ? employees[0] : undefined;
  if (staff && !own) return <p className="crm-alert">Tài khoản chưa liên kết hồ sơ nhân viên. Vui lòng liên hệ quản lý cấp cao.</p>;
  const editId = !staff && editing && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(editing) ? editing : null;
  const [row] = editId ? await allRows<Attendance>('crm_daily_shifts',{id:'eq.'+editId}).catch(()=>[]) : [];
  if(editId&&!row)return <p className="crm-alert">Không tìm thấy ca cần sửa. Vui lòng tải lại.</p>;
  const chosen = row?.work_day ?? (day && parseDisplayDate(dateLabel(day)) === day ? day : today);
  const month = chosen.slice(0,7);
  const [year,number] = month.split('-').map(Number);
  const iso = (date:Date)=>date.toISOString().slice(0,10);

  const next = iso(new Date(Date.UTC(year,number,1)));
  const todayDate = new Date(today+'T00:00:00Z');
  const weekStart = new Date(todayDate);
  weekStart.setUTCDate(todayDate.getUTCDate() - (todayDate.getUTCDay()+6)%7);
  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekStart.getUTCDate()+6);
  const monthEnd = new Date(Date.UTC(todayDate.getUTCFullYear(),todayDate.getUTCMonth()+1,0));
  const range = period === 'week' ? crmDateRange(dateLabel(iso(weekStart)),dateLabel(iso(weekEnd)))
    : period === 'month' ? crmDateRange(dateLabel(today.slice(0,7)+'-01'),dateLabel(iso(monthEnd)))
    : crmDateRange(from,to);
  const calendarFilter = `and(work_day.gte.${month}-01,work_day.lt.${next})`;
  const periodFilters = [
    range.start && `work_day.gte.${range.start}`,
    range.end && `work_day.lte.${range.end}`,
  ].filter(Boolean).join(',');
  const filters:Record<string,string> = range.active
    ? {or:`(${calendarFilter},and(${periodFilters}))`}
    : {and:`(work_day.gte.${month}-01,work_day.lt.${next})`};
  if (own) filters.employee_id = 'eq.' + own.id;
  const [attendance, wallet] = await Promise.all([
    allRows<Attendance>('crm_daily_shifts',{...filters,select:'id,employee_id,order_id,work_day,start_time,end_time,shift_finish,extra_start,work_minutes,regular_minutes,break_minutes,daily_rate,overtime_factor'+(staff?'':',note')}).catch(()=>null),
    own ? allRows<{id:string;balance:number}>('crm_employee_wallet_balances',{id:'eq.'+own.id}).catch(()=>null) : null,
  ]);
  if (!attendance) return <p className="crm-alert">Chưa tải được chấm công. Kiểm tra kết nối và bản cập nhật ColorC-ChamCong.sql.</p>;
  return <AttendanceDesk key={[chosen,editing,period,from,to,open,attendance.map(a=>[a.id,a.employee_id,a.order_id,a.start_time,a.end_time,a.extra_start,a.shift_finish,a.break_minutes].join(':')).join(',')].join(':')} {...{employees,orders,today,staff,open,period,from,to,attendance,wallet,initial:chosen,editing:row?.id}}/>;
}
