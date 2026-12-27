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
    allRows<Attendance>('crm_daily_shifts',filters).catch(()=>null),
    own ? allRows<{id:string;balance:number}>('crm_employee_wallet_balances',{id:'eq.'+own.id}).catch(()=>null) : null,
  ]);
  if (!attendance) return <p className="crm-alert">Chưa tải được chấm công. Kiểm tra kết nối và bản cập nhật crm-phase12.sql.</p>;
  const counts = new Map<string,{count:number;extraMinutes:number;minutesByEmployee:Map<string,number>;maxMinutes:number}>();
  for (const item of attendance) {
    const day = counts.get(item.work_day) ?? {count:0,extraMinutes:0,minutesByEmployee:new Map<string,number>(),maxMinutes:0};
    const minutes = (day.minutesByEmployee.get(item.employee_id) ?? 0) + item.work_minutes;
    day.minutesByEmployee.set(item.employee_id,minutes);
    day.maxMinutes = Math.max(day.maxMinutes,minutes);
    day.count++;
    day.extraMinutes += attendancePay(item).extraMinutes;
    counts.set(item.work_day,day);
  }
  const rows = attendance.filter(item=>range.active ? range.includes(item.work_day) : item.work_day===chosen)
    .sort((a,b)=>a.work_day.localeCompare(b.work_day) || a.start_time.localeCompare(b.start_time));
  const employeeNames = new Map(employees.map(item=>[item.id,item.name]));
  const orderNames = new Map(orders.map(item=>[item.id,item.title]));
  const decimal = new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3});
  const hours = (minutes:number)=>decimal.format(minutes/60);
  const reportPeriod = period === 'week' ? 'Tuần này' : period === 'month' ? 'Tháng này'
    : range.active ? [range.start && 'Từ '+dateLabel(range.start),range.end && 'đến '+dateLabel(range.end)].filter(Boolean).join(' ')
    : dateLabel(chosen);
  const reportShifts = staff ? [] : rows.map(item=>{
    const pay = attendancePay(item);
    return {
      row:{name:employeeNames.get(item.employee_id) ?? 'Nhân viên',workDay:item.work_day,days:pay.regularMinutes/480,
        dailyRate:item.daily_rate,overtime:0,overtimeRate:null,
        overtimeEntries:pay.extraMinutes ? [{day:item.work_day,hours:pay.extraMinutes/60,rate:null,note:item.note}] : []},
      factor:item.overtime_factor,
      source:orderNames.get(item.order_id) ?? 'Ca chấm công',
    };
  });
  const monthRows=attendance.filter(a=>a.work_day.startsWith(month+'-'));
  const totals=employees.filter(e=>!e.archived_at||monthRows.some(a=>a.employee_id===e.id)).map(e=>{
    const entries=monthRows.filter(a=>a.employee_id===e.id).map(attendancePay);
    return {id:e.id,name:e.code+' · '+e.name,count:entries.length,
      minutes:entries.reduce((s,x)=>s+x.regularMinutes,0),extra:entries.reduce((s,x)=>s+x.extraMinutes,0),
      basePay:entries.reduce((s,x)=>s+x.base,0),extraPay:entries.reduce((s,x)=>s+x.extra,0)};
  });
  const finish=(row?.shift_finish??row?.end_time??'17:00').slice(0,5);
  const extra=row?.extra_start?.slice(0,5)??'';
  const mins=(v:string)=>Number(v.slice(0,2))*60+Number(v.slice(3));
  const rest=(row?.break_minutes??60)-(extra?(mins(extra)-mins(finish)+1440)%1440:0);
  return <div className="crm-stack">
    {own && <section className="crm-card crm-toolbar crm-personal-fund" aria-label="Tồn quỹ của tôi">
      <div>
        <h2>Tồn quỹ của tôi</h2>
        {wallet ? <strong>{currency(Number(wallet[0]?.balance ?? 0))}</strong> : <span>Chưa tải được số dư</span>}
      </div>
      <Link className="button compact outline" href="/crm?tab=fund"><ActionIcon kind="wallet"/> Xem sổ quỹ</Link>
    </section>}
    <MonthPay key={month} month={month.slice(5)+'/'+year} items={totals}/>
    <section className="crm-card crm-att-calendar" aria-label="Lịch chấm công">
      <div className="crm-toolbar"><h2>Tháng {number}/{year}</h2><div className="crm-action-group">
        <Link className="button compact outline" href={href(previous)} aria-label="Tháng trước" title="Tháng trước"><ActionIcon kind="prev"/></Link>
        <Link className="button compact outline" href={href(today)}>Hôm nay</Link>
        <Link className="button compact outline" href={href(next)} aria-label="Tháng sau" title="Tháng sau"><ActionIcon kind="next"/></Link>
      </div></div>
      <div className="crm-att-days">
        {['T2','T3','T4','T5','T6','T7','CN'].map(label=><span key={label}>{label}</span>)}
        {Array.from({length:offset},(_,index)=><span key={'empty'+index} aria-hidden="true"/>)}
        {Array.from({length:days},(_,index)=>{
          const date = month+'-'+String(index+1).padStart(2,'0');
          const info = counts.get(date);
          const minutes = info?.maxMinutes ?? 0;
          const fill = Math.min(minutes / 480,1);
          const style = minutes ? {'--attendance-fill':fill*100+'%'} as CSSProperties : undefined;
          return <Link key={date} style={style} data-worked={minutes > 0 || undefined} href={href(date)+'&open=1'} aria-haspopup="dialog" aria-current={date===chosen?'date':undefined} aria-label={`${dateLabel(date)}, ${info?.count ?? 0} ca${minutes ? ', '+(staff ? '' : 'cao nhất ')+hours(minutes)+' giờ thực làm' : ''}${info?.extraMinutes ? ', tăng ca '+hours(info.extraMinutes)+' giờ' : ''}`}>
            <strong>{index+1}</strong>{info && <div className="crm-att-day-data"><small>{info.count} ca</small>{info.extraMinutes > 0 && <small className="crm-att-extra"><span>TC </span>{hours(info.extraMinutes)} giờ</small>}</div>}
          </Link>;
        })}
      </div>
    </section>
    {(open || row) && <AttendanceDialog key={row?.id ?? chosen} closeHref={href(chosen)}>
    <section className="crm-card">
      <h2 id="attendance-dialog-title">{row ? 'Sửa ca làm' : 'Ghi ca làm'} · {dateLabel(chosen)}</h2>
      {!employees.length || !orders.length ? <p>{staff ? 'Chưa có dự án để chấm công.' : 'Thêm nhân viên và dự án để chấm công.'}</p> :
        <form className="crm-fields cc-shift-form" action={saveAttendance} key={row?.id ?? chosen}>
          <input type="hidden" name="id" value={row?.id ?? ''}/>
          <input type="hidden" name="work_day" value={dateLabel(chosen)}/>
          {own ? <p>Nhân viên: <strong>{own.code} · {own.name}</strong></p> :
            <label>Nhân viên<select name="employee_id" required defaultValue={row?.employee_id ?? ''}><option value="">Chọn nhân viên</option>{employees.filter(item=>!item.archived_at || item.id === row?.employee_id).map(item=><option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}</select></label>}
          <label>Dự án<select name="order_id" required defaultValue={row?.order_id ?? ''}><option value="">Chọn dự án</option>{orders.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
          <ShiftPicker start={row?.start_time.slice(0,5)??'08:00'} finish={finish} rest={rest} extra={extra} end={extra?row!.end_time.slice(0,5):''}/>
          {row&&<Link href={href(chosen)+'&open=1'}>Thêm ca mới</Link>}
        </form>}
    </section></AttendanceDialog>}
    <section className="crm-card crm-att-journal" id="ca-lam">
      <div className="crm-toolbar"><div><h2>Ca làm · {reportPeriod}</h2>
        <p>{rows.length} ca · Tăng ca {hours(rows.reduce((sum,item)=>sum+attendancePay(item).extraMinutes,0))} giờ</p>
      </div><div className="crm-action-group">
        {!staff && <LaborPrintButton project="Các dự án trong danh sách" day={range.active ? [range.start && dateLabel(range.start),range.end && dateLabel(range.end)].filter(Boolean).join(' – ') : dateLabel(chosen)}
          code="Chấm công" details={defaultSheet} gross={0} tax={0} shifts={reportShifts}/>}
        <Link className="button compact outline" href={href(chosen)+'&open=1'} aria-haspopup="dialog"><ActionIcon kind="clock"/> Ghi ca</Link>
      </div></div>
      <div className="crm-action-group">
        <Link className="button compact outline" href={href(today)+'&period=week#ca-lam'} aria-current={period==='week' ? 'true' : undefined}>Tuần này</Link>
        <Link className="button compact outline" href={href(today)+'&period=month#ca-lam'} aria-current={period==='month' ? 'true' : undefined}>Tháng này</Link>
        {range.active && <Link href={href(chosen)+'#ca-lam'}>Xem ngày đã chọn</Link>}
      </div>
      <form className="crm-filter crm-time-filter" action="/crm#ca-lam">
        <input type="hidden" name="tab" value="attendance"/>
        <input type="hidden" name="day" value={chosen}/>
        <DateRangeFields range={range}/>
        <button className="button compact">Lọc thời gian</button>
      </form>
      {range.error && <p className="crm-alert" role="alert">{range.error}</p>}
      {rows.length ? <div className="crm-table"><table><thead><tr><th>Nhân viên</th><th>Dự án</th><th>Ca làm</th><th>Công thường</th><th>Tăng ca</th>{!staff && <><th>Tổng tiền</th><th>Thao tác</th></>}</tr></thead><tbody>
        {rows.map(item=>{
          const pay = attendancePay(item);
          return <tr key={item.id}>
            <td data-label="Nhân viên"><strong>{employeeNames.get(item.employee_id)}</strong></td>
            <td data-label="Dự án">{orderNames.get(item.order_id)}</td>
            <td data-label="Ca làm"><span className="crm-att-value">{item.start_time.slice(0,5)}–{(item.shift_finish??item.end_time).slice(0,5)}</span>{item.extra_start&&<small>TC {item.extra_start.slice(0,5)}–{item.end_time.slice(0,5)}</small>}<small>{range.active && dateLabel(item.work_day)+' · '}{hours(item.work_minutes)} giờ thực làm</small></td>
            <td data-label="Công thường" className="crm-att-numeric"><span className="crm-att-value">{hours(pay.regularMinutes)} giờ · {decimal.format(pay.regularMinutes/480)} công</span>{!staff && <small>{sheetMoney(pay.base)}</small>}</td>
            <td data-label="Tăng ca" className="crm-att-numeric"><span className="crm-att-value">{hours(pay.extraMinutes)} giờ</span>{!staff && <small>{sheetMoney(pay.extra)}</small>}</td>
            {!staff && <>
              <td data-label="Tổng tiền" className="crm-att-numeric"><strong className="crm-att-value">{sheetMoney(pay.total)}</strong></td>
              <td data-label="Thao tác"><Link className="crm-expense-icon" aria-label="Sửa ca làm" title="Sửa ca làm" href={`${href(item.work_day)}&edit=${item.id}`}><ActionIcon kind="edit"/></Link></td>
            </>}
          </tr>;
        })}
      </tbody></table></div> : <p>Chưa có ca làm trong thời gian đã chọn.</p>}
    </section>
  </div>;
}
