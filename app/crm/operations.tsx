import Link from 'next/link';
import { allRows } from './data';
import { DateField, MoneyField } from './fields';
import { saveAttendance, saveEmployee, saveMaterial } from './operations-actions';
import type { Attendance, Employee, StockMaterial } from './operations-model';
import { currency, dateLabel, type Order } from './model';

export function EmployeeList({employees,editing}: {employees:Employee[];editing?:string}) {
  const row = employees.find(item=>item.id === editing);
  return <section className="crm-card">
    <h2>{row ? 'Sửa nhân viên' : 'Thêm nhân viên'}</h2>
    <form className="crm-fields" action={saveEmployee} key={row?.id ?? 'new'}>
      <input type="hidden" name="id" value={row?.id ?? ''}/>
      <label>Họ tên<input name="name" maxLength={100} required defaultValue={row?.name}/></label>
      <label>Số điện thoại<input name="phone" type="tel" maxLength={32} defaultValue={row?.phone}/></label>
      <MoneyField label="Đơn giá công (₫)" name="daily_rate" initial={row?.daily_rate ?? 0}/>
      <div className="crm-full crm-action-group"><button className="button">Lưu nhân viên</button>{row && <Link href="/crm?tab=employees">Thêm mới</Link>}</div>
    </form>
    <h2>Danh sách nhân viên</h2>
    <div className="crm-table"><table><thead><tr><th>Mã NV</th><th>Họ tên</th><th>Điện thoại</th><th>Đơn giá công</th><th/></tr></thead><tbody>
      {employees.map(item=><tr key={item.id}><td data-label="Mã NV">{item.code}</td><td data-label="Họ tên">{item.name}</td><td data-label="Điện thoại">{item.phone || '—'}</td><td data-label="Đơn giá công">{currency(item.daily_rate)}</td><td><Link href={`/crm?tab=employees&edit=${item.id}`}>Sửa</Link></td></tr>)}
    </tbody></table></div>
    {!employees.length && <p>Chưa có nhân viên.</p>}
  </section>;
}
export function MaterialList({materials,editing}: {materials:StockMaterial[];editing?:string}) {
  const row = materials.find(item=>item.id === editing);
  return <section className="crm-card">
    <h2>{row ? 'Sửa vật tư' : 'Thêm vật tư'}</h2>
    <form className="crm-fields" action={saveMaterial} key={row?.id ?? 'new'}>
      <input type="hidden" name="id" value={row?.id ?? ''}/>
      <label>Tên vật tư<input name="name" maxLength={140} required defaultValue={row?.name}/></label>
      <label>Đơn vị<input name="unit" maxLength={30} required placeholder="Ví dụ: tấm, m², bộ" defaultValue={row?.unit}/></label>
      <label>Số lượng trong kho<input name="stock" required type="number" min="0" step=".001" defaultValue={row?.stock ?? 0}/></label>
      <MoneyField label="Đơn giá (₫)" name="unit_price" initial={row?.unit_price ?? 0}/>
      <div className="crm-full crm-action-group"><button className="button">Lưu vật tư</button>{row && <Link href="/crm?tab=materials">Thêm mới</Link>}</div>
    </form>
    <h2>Danh mục kho</h2>
    <div className="crm-table"><table><thead><tr><th>Mã vật tư</th><th>Tên vật tư</th><th>Tồn kho</th><th>Đơn giá</th><th/></tr></thead><tbody>
      {materials.map(item=><tr key={item.id}><td data-label="Mã vật tư">{item.code}</td><td data-label="Vật tư">{item.name}</td><td data-label="Tồn kho">{item.stock} {item.unit}</td><td data-label="Đơn giá">{currency(item.unit_price)}</td><td><Link href={`/crm?tab=materials&edit=${item.id}`}>Sửa</Link></td></tr>)}
    </tbody></table></div>
    {!materials.length && <p>Chưa có vật tư trong danh mục.</p>}
  </section>;
}
export async function AttendanceList({employees,orders,today,editing}: {employees:Employee[];orders:Order[];today:string;editing?:string}) {
  const attendance = await allRows<Attendance>('crm_attendance').catch(()=>null);
  if (!attendance) return <p className="crm-alert">Chưa tải được chấm công. Kiểm tra cập nhật cơ sở dữ liệu CRM.</p>;
  const rows = attendance.sort((a,b)=>b.work_day.localeCompare(a.work_day) || b.start_time.localeCompare(a.start_time));
  const row = rows.find(item=>item.id === editing);
  const employeeNames = new Map(employees.map(item=>[item.id,item.name]));
  const orderNames = new Map(orders.map(item=>[item.id,item.title]));
  const decimal = new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3});
  return <section className="crm-card">
    <h2>{row ? 'Sửa ca làm' : 'Ghi ca làm'}</h2>
    <p>8 giờ thực làm = 1 công. Phần vượt 8 giờ được tính tăng ca. Giờ kết thúc sớm hơn giờ bắt đầu được tính sang ngày hôm sau.</p>
    {!employees.length || !orders.length ? <p>Thêm <Link href="/crm?tab=employees">nhân viên</Link> và <Link href="/crm?tab=orders&new=1">dự án</Link> để chấm công.</p> :
      <form className="crm-fields" action={saveAttendance} key={row?.id ?? 'new'}>
        <input type="hidden" name="id" value={row?.id ?? ''}/>
        <label>Nhân viên<select name="employee_id" required defaultValue={row?.employee_id ?? ''}><option value="">Chọn nhân viên</option>{employees.map(item=><option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}</select></label>
        <label>Dự án<select name="order_id" required defaultValue={row?.order_id ?? ''}><option value="">Chọn dự án</option>{orders.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
        <DateField name="work_day" label="Ngày làm" initial={row?.work_day ?? today} required/>
        <label>Bắt đầu<input name="start_time" type="time" required defaultValue={row?.start_time.slice(0,5) ?? '08:00'}/></label>
        <label>Kết thúc<input name="end_time" type="time" required defaultValue={row?.end_time.slice(0,5) ?? '17:00'}/></label>
        <label>Nghỉ (phút)<input name="break_minutes" type="number" required min="0" max="720" defaultValue={row?.break_minutes ?? 60}/></label>
        <label>Hệ số tăng ca<input name="overtime_factor" type="number" required min="0" max="10" step=".01" defaultValue={row?.overtime_factor ?? 1.5}/></label>
        <label>Ghi chú<input name="note" maxLength={500} defaultValue={row?.note}/></label>
        <div className="crm-full crm-action-group"><button className="button">Lưu và đồng bộ Sổ chi</button>{row && <Link href="/crm?tab=attendance">Thêm ca mới</Link>}</div>
      </form>}
    <h2>Nhật ký chấm công</h2>
    <div className="crm-table"><table><thead><tr><th>Ngày</th><th>Nhân viên</th><th>Dự án</th><th>Ca làm</th><th>Công</th><th>Tăng ca</th><th>Chi phí</th><th/></tr></thead><tbody>
      {rows.map(item=>{
        const regular = Math.min(480,item.work_minutes);
        const extra = Math.max(0,item.work_minutes-480);
        const total = Math.round(regular*item.daily_rate/480) + Math.round(extra*Math.round(item.daily_rate*item.overtime_factor)/480);
        return <tr key={item.id}><td data-label="Ngày">{dateLabel(item.work_day)}</td><td data-label="Nhân viên">{employeeNames.get(item.employee_id)}</td><td data-label="Dự án">{orderNames.get(item.order_id)}</td><td data-label="Ca làm">{item.start_time.slice(0,5)}–{item.end_time.slice(0,5)}</td><td data-label="Công">{decimal.format(regular/480)}</td><td data-label="Tăng ca">{decimal.format(extra/60)} giờ</td><td data-label="Chi phí">{currency(total)}</td><td><Link href={`/crm?tab=attendance&edit=${item.id}`}>Sửa</Link></td></tr>;
      })}
    </tbody></table></div>
    {!rows.length && <p>Chưa có ca làm.</p>}
  </section>;
}
