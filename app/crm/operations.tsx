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
      <MoneyField label="Đơn giá công (₫)" name="daily_rate" initial={row?.daily_rate ?? 0}/>
      <div className="crm-full crm-action-group"><button className="button">Lưu nhân viên</button>{row && <Link href="/crm?tab=employees">Thêm mới</Link>}</div>
    </form>
    </section>}
    <section className="crm-card crm-catalog-list">
      <div className="crm-toolbar"><div><h2>Danh sách nhân viên</h2><p>{archived ? 'Đã lưu trữ' : 'Đang sử dụng'}</p></div>
        <Link className="button compact outline" href={archived ? '/crm?tab=employees' : '/crm?tab=employees&archived=1'}>{archived ? 'Đang sử dụng' : 'Đã lưu trữ'}</Link>
      </div>
    <div className="crm-table"><table><thead><tr><th>Mã NV</th><th>Họ tên</th><th>Điện thoại</th><th>Đơn giá công</th><th/></tr></thead><tbody>
      {employees.map(item=><tr key={item.id}><td data-label="Mã NV"><span className="crm-catalog-code">{item.code}</span></td><td data-label="Họ tên"><strong>{item.name}</strong></td><td data-label="Điện thoại">{item.phone || '—'}</td><td data-label="Đơn giá công">{currency(item.daily_rate)}</td><td data-label="Thao tác"><div className="crm-action-group crm-catalog-actions"><Link className="button compact outline" href={`/crm?tab=fund&employee=${item.id}`}>Sổ quỹ</Link>
          {!archived && <Link className="button compact outline" href={`/crm?tab=employees&edit=${item.id}`}>Sửa</Link>}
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
      <label>Số lượng trong kho<input name="stock" required type="number" min="0" step=".001" defaultValue={row?.stock ?? 0}/></label>
      <MoneyField label="Đơn giá (₫)" name="unit_price" initial={row?.unit_price ?? 0}/>
      <div className="crm-full crm-action-group"><button className="button">Lưu vật tư</button>{row && <Link href="/crm?tab=materials">Thêm mới</Link>}</div>
    </form>
    </section>}
    <section className="crm-card crm-catalog-list">
      <div className="crm-toolbar"><div><h2>Danh mục kho</h2><p>{archived ? 'Đã lưu trữ' : 'Đang sử dụng'}</p></div>
        <Link className="button compact outline" href={archived ? '/crm?tab=materials' : '/crm?tab=materials&archived=1'}>{archived ? 'Đang sử dụng' : 'Đã lưu trữ'}</Link>
      </div>
    <div className="crm-table"><table><thead><tr><th>Mã vật tư</th><th>Tên vật tư</th><th>Tồn kho</th><th>Đơn giá</th><th/></tr></thead><tbody>
      {materials.map(item=><tr key={item.id}><td data-label="Mã vật tư"><span className="crm-catalog-code">{item.code}</span></td><td data-label="Vật tư"><strong>{item.name}</strong></td><td data-label="Tồn kho">{item.stock} {item.unit}</td><td data-label="Đơn giá">{currency(item.unit_price)}</td><td data-label="Thao tác"><div className="crm-action-group crm-catalog-actions">
          {!archived && <Link className="button compact outline" href={`/crm?tab=materials&edit=${item.id}`}>Sửa</Link>}
          <form action={archiveMaterial}><input type="hidden" name="id" value={item.id}/>
            {archived ? <><input type="hidden" name="restore" value="1"/><button className="button compact outline">Khôi phục</button></> : <CatalogRemove name={item.name}/>}
          </form>
        </div></td></tr>)}
    </tbody></table></div>
    {!materials.length && <p>Chưa có vật tư trong danh mục.</p>}
  </section></div>;
}
export async function AttendanceList({employees,orders,today,editing,day,staff,open}: {
  employees:Employee[];orders:Pick<Order,'id'|'title'>[];today:string;editing?:string;day?:string;staff?:boolean;open?:boolean;
}) {
  const own = staff ? employees[0] : undefined;
  if (staff && !own) return <p className="crm-alert">Tài khoản chưa liên kết hồ sơ nhân viên. Vui lòng liên hệ quản lý cấp cao.</p>;
  const editId = !staff && editing && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(editing) ? editing : null;
  const [row] = editId ? await allRows<Attendance>('crm_attendance',{id:'eq.'+editId}).catch(()=>[]) : [];
  const chosen = row?.work_day ?? (day && parseDisplayDate(dateLabel(day)) === day ? day : today);
  const month = chosen.slice(0,7);
  const [year,number] = month.split('-').map(Number);
  const iso = (date:Date)=>date.toISOString().slice(0,10);
  const first = new Date(Date.UTC(year,number-1,1));
  const next = iso(new Date(Date.UTC(year,number,1)));
  const previous = iso(new Date(Date.UTC(year,number-2,1)));
  const days = new Date(Date.UTC(year,number,0)).getUTCDate();
  const offset = (first.getUTCDay()+6)%7;
  const href = (date:string)=>`/crm?tab=attendance&day=${date}`;
  const filters:Record<string,string> = {and:`(work_day.gte.${month}-01,work_day.lt.${next})`};
  if (own) filters.employee_id = 'eq.' + own.id;
  const attendance = await allRows<Attendance>('crm_attendance',filters).catch(()=>null);
  if (!attendance) return <p className="crm-alert">Chưa tải được chấm công. Kiểm tra cập nhật cơ sở dữ liệu CRM.</p>;
  const counts = new Map<string,number>();
  for (const item of attendance) counts.set(item.work_day,(counts.get(item.work_day) ?? 0)+1);
  const rows = attendance.filter(item=>item.work_day===chosen).sort((a,b)=>a.start_time.localeCompare(b.start_time));
  const employeeNames = new Map(employees.map(item=>[item.id,item.name]));
  const orderNames = new Map(orders.map(item=>[item.id,item.title]));
  const decimal = new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3});
  return <div className="crm-stack">
    <section className="crm-card crm-att-calendar" aria-label="Lịch chấm công">
      <div className="crm-toolbar"><h2>Tháng {number}/{year}</h2><div className="crm-action-group">
        <Link className="button compact outline" href={href(previous)} aria-label="Tháng trước">‹</Link>
        <Link className="button compact outline" href={href(today)}>Hôm nay</Link>
        <Link className="button compact outline" href={href(next)} aria-label="Tháng sau">›</Link>
      </div></div>
      <div className="crm-att-days">
        {['T2','T3','T4','T5','T6','T7','CN'].map(label=><span key={label}>{label}</span>)}
        {Array.from({length:offset},(_,index)=><span key={'empty'+index} aria-hidden="true"/>)}
        {Array.from({length:days},(_,index)=>{
          const date = month+'-'+String(index+1).padStart(2,'0');
          const count = counts.get(date) ?? 0;
          return <Link key={date} href={href(date)+'&open=1'} aria-haspopup="dialog" aria-current={date===chosen?'date':undefined} aria-label={`${dateLabel(date)}, ${count} ca`}>
            <strong>{index+1}</strong>{count > 0 && <small>{count} ca</small>}
          </Link>;
        })}
      </div>
    </section>
    {(open || row) && <AttendanceDialog key={row?.id ?? chosen} closeHref={href(chosen)}>
    <section className="crm-card">
      <h2 id="attendance-dialog-title">{row ? 'Sửa ca làm' : 'Ghi ca làm'} · {dateLabel(chosen)}</h2>
      <p>8 giờ bằng 1 công. Giờ vượt 8 giờ được tính tăng ca. Ca kết thúc sớm hơn giờ bắt đầu sẽ tính qua đêm.</p>
      {!employees.length || !orders.length ? <p>{staff ? 'Chưa có dự án để chấm công.' : 'Thêm nhân viên và dự án để chấm công.'}</p> :
        <form className="crm-fields" action={saveAttendance} key={row?.id ?? chosen}>
          <input type="hidden" name="id" value={row?.id ?? ''}/>
          <input type="hidden" name="work_day" value={dateLabel(chosen)}/>
          {own ? <p>Nhân viên: <strong>{own.code} · {own.name}</strong></p> :
            <label>Nhân viên<select name="employee_id" required defaultValue={row?.employee_id ?? ''}><option value="">Chọn nhân viên</option>{employees.filter(item=>!item.archived_at || item.id === row?.employee_id).map(item=><option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}</select></label>}
          <label>Dự án<select name="order_id" required defaultValue={row?.order_id ?? ''}><option value="">Chọn dự án</option>{orders.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
          <label>Bắt đầu<input name="start_time" type="time" required defaultValue={row?.start_time.slice(0,5) ?? '08:00'}/></label>
          <label>Kết thúc<input name="end_time" type="time" required defaultValue={row?.end_time.slice(0,5) ?? '17:00'}/></label>
          <label>Ghi chú<input name="note" maxLength={500} defaultValue={row?.note}/></label>
          <div className="crm-full crm-action-group"><button className="button">Lưu chấm công</button>{row && <Link href={href(chosen)+'&open=1'}>Thêm ca mới</Link>}</div>
        </form>}
    </section></AttendanceDialog>}
    <section className="crm-card"><h2>Các ca ngày {dateLabel(chosen)}</h2>
      {rows.length ? <div className="crm-table"><table><thead><tr><th>Nhân viên</th><th>Dự án</th><th>Ca làm</th><th>Công</th><th>Tăng ca</th>{!staff && <><th>Chi phí</th><th>Thao tác</th></>}</tr></thead><tbody>
        {rows.map(item=>{
          const regular = Math.min(480,item.work_minutes);
          const extra = Math.max(0,item.work_minutes-480);
          const total = Math.round(regular*item.daily_rate/480) + Math.round(extra*Math.round(item.daily_rate*item.overtime_factor)/480);
          return <tr key={item.id}><td data-label="Nhân viên">{employeeNames.get(item.employee_id)}</td><td data-label="Dự án">{orderNames.get(item.order_id)}</td><td data-label="Ca làm">{item.start_time.slice(0,5)}–{item.end_time.slice(0,5)}</td><td data-label="Công">{decimal.format(regular/480)}</td><td data-label="Tăng ca">{decimal.format(extra/60)} giờ</td>{!staff && <><td data-label="Chi phí">{currency(total)}</td><td><Link href={`${href(chosen)}&edit=${item.id}`}>Sửa</Link></td></>}</tr>;
        })}
      </tbody></table></div> : <p>Chưa có ca làm trong ngày này.</p>}
    </section>
  </div>;
}
