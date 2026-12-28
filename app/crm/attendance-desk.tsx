'use client';
import {useState,useTransition,useEffect} from 'react';
import {useRouter} from 'next/navigation';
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

import { MoneyField } from './fields';
import { CatalogRemove } from './catalog-remove';
import {saveAttendance} from './operations-actions';
import type { Attendance, Employee, StockMaterial } from './operations-model';
import { currency, dateLabel, parseDisplayDate, type Order } from './model';


export function AttendanceDesk({employees,orders,today,staff,open,period,from,to,attendance,wallet,initial,editing}:{
 employees:Employee[];orders:Pick<Order,'id'|'title'>[];today:string;staff?:boolean;open?:boolean;period?:string;from?:string;to?:string;attendance:Attendance[];wallet:{id:string;balance:number}[]|null;initial:string;editing?:string
}){
 const own=staff?employees[0]:undefined;
 const [chosen,choose]=useState(initial);
 const [dialog,show]=useState(Boolean(open||editing));
 useEffect(()=>{show(Boolean(open||editing))},[attendance,open,editing]);
 const [edit,setEdit]=useState(editing);
 const [person,select]=useState('');
 const [view,switchView]=useState(period||from||to?'journal':'calendar');
 const [filter,change]=useState(period||from||to?'remote':'day');
 const [pending,start]=useTransition();
 const router=useRouter();
 const row=edit?attendance.find(a=>a.id===edit):undefined;
 function launch(date:string,id?:string){choose(date);setEdit(id);show(true);change('day')}
  const month = initial.slice(0,7);
  const [year,number] = month.split('-').map(Number);
  const iso = (date:Date)=>date.toISOString().slice(0,10);
  const first = new Date(Date.UTC(year,number-1,1));
  const next = iso(new Date(Date.UTC(year,number,1)));
  const previous = iso(new Date(Date.UTC(year,number-2,1)));
  const days = new Date(Date.UTC(year,number,0)).getUTCDate();
  const offset = (first.getUTCDay()+6)%7;
  const href = (date:string)=>`/crm/cham-cong/${date}`;
  const todayDate = new Date(today+'T00:00:00Z');
  const weekStart = new Date(todayDate);
  weekStart.setUTCDate(todayDate.getUTCDate() - (todayDate.getUTCDay()+6)%7);
  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekStart.getUTCDate()+6);
  const monthEnd = new Date(Date.UTC(todayDate.getUTCFullYear(),todayDate.getUTCMonth()+1,0));
  const remoteRange = period === 'week' ? crmDateRange(dateLabel(iso(weekStart)),dateLabel(iso(weekEnd)))
    : period === 'month' ? crmDateRange(dateLabel(today.slice(0,7)+'-01'),dateLabel(iso(monthEnd)))
    : crmDateRange(from,to);

 const range=filter==='remote'?remoteRange:filter==='month'?crmDateRange(dateLabel(month+'-01'),dateLabel(month+'-'+String(days).padStart(2,'0'))):crmDateRange();
 const visible=person?attendance.filter(a=>a.employee_id===person):attendance;
  const counts = new Map<string,{count:number;extraMinutes:number;minutesByEmployee:Map<string,number>;maxMinutes:number}>();
  for (const item of visible) {
    const day = counts.get(item.work_day) ?? {count:0,extraMinutes:0,minutesByEmployee:new Map<string,number>(),maxMinutes:0};
    const minutes = (day.minutesByEmployee.get(item.employee_id) ?? 0) + item.work_minutes;
    day.minutesByEmployee.set(item.employee_id,minutes);
    day.maxMinutes = Math.max(day.maxMinutes,minutes);
    day.count++;
    day.extraMinutes += attendancePay(item).extraMinutes;
    counts.set(item.work_day,day);
  }
  const rows = visible.filter(item=>range.active ? range.includes(item.work_day) : item.work_day===chosen)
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
  return <div className="crm-stack cc-desk">
    <div className="cc-head"><div><small>COLOR C · NHÂN SỰ</small><h1>Chấm công và lương</h1></div>
    <input type="month" aria-label="Kỳ công" value={month} onChange={e=>{const v=e.target.value;if(v&&v!==month)start(()=>router.push(href(v+'-01')))}}/>
    <button className="button" disabled={pending} onClick={()=>launch(chosen)}>{pending?'Đang tải…':'+ Ghi ca · '+dateLabel(chosen)}</button></div>
    <div className="cc-nav" aria-label="Chế độ xem">{[['calendar','Lịch công','calendar'],['journal','Ca làm','clock'],['pay','Bảng lương','wallet']].map(([k,v,icon])=><button key={k} aria-pressed={view===k} onClick={()=>{switchView(k);if(k==='journal'&&filter==='day')change('month')}}><ActionIcon kind={icon as 'clock'}/>{v}</button>)}</div>
    {own && <section className="crm-card crm-toolbar crm-personal-fund" aria-label="Tồn quỹ của tôi">
      <div>
        <h2>Tồn quỹ của tôi</h2>
        {wallet ? <strong>{currency(Number(wallet[0]?.balance ?? 0))}</strong> : <span>Chưa tải được số dư</span>}
      </div>
      <Link className="button compact outline" href="/crm?tab=fund"><ActionIcon kind="wallet"/> Xem sổ quỹ</Link>
    </section>}
    <MonthPay id={person} set={select} key={month} month={month.slice(5)+'/'+year} items={totals}/>
    {!staff && <Link className="button compact outline" href={"/crm/luong?month="+month}>Quyết toán và thanh toán lương →</Link>}
    {view==='pay'&&<section className="crm-card cc-wages"><h2>Bảng lương · {number}/{year}</h2>
   {totals.filter(t=>!person||person===t.id).map(t=><button key={t.id} onClick={()=>{select(t.id);change('month');switchView('journal')}}>
   <strong>{t.name}</strong><span>{t.count} ca · {decimal.format(t.minutes/480)} công · {hours(t.minutes)} giờ thường</span><span>TC {hours(t.extra)} giờ · {currency(t.extraPay)}</span><b>{currency(t.basePay+t.extraPay)} ›</b></button>)}
   <small>Chọn nhân viên để xem các ca trong tháng. Giờ thường tính theo đơn giá ngày chia 8. Tăng ca dùng hệ số lưu theo ca.</small></section>}
    {view==='calendar'&&<section className="crm-card crm-att-calendar" aria-label="Lịch chấm công">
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
          return <a key={date} onClick={e=>{if(e.metaKey||e.ctrlKey)return;e.preventDefault();launch(date)}} style={style} data-worked={minutes > 0 || undefined} href={href(date)+'?open=1'} aria-haspopup="dialog" aria-current={date===chosen?'date':undefined} aria-label={`${dateLabel(date)}, ${info?.count ?? 0} ca${minutes ? ', '+(staff ? '' : 'cao nhất ')+hours(minutes)+' giờ thực làm' : ''}${info?.extraMinutes ? ', tăng ca '+hours(info.extraMinutes)+' giờ' : ''}`}>
            <strong>{index+1}</strong>{info && <div className="crm-att-day-data"><small>{info.count} ca</small>{info.extraMinutes > 0 && <small className="crm-att-extra"><span>TC </span>{hours(info.extraMinutes)} giờ</small>}</div>}
          </a>;
        })}
      </div>
    </section>}
    {dialog && <AttendanceDialog key={row?.id ?? chosen} onDismiss={()=>{show(false);if(open||editing)router.replace(href(chosen),{scroll:false})}}>
    <section className="crm-card">
      <h2 id="attendance-dialog-title">{row ? 'Sửa ca làm' : 'Ghi ca làm'} · {dateLabel(chosen)}</h2>
      {!employees.length || !orders.length ? <p>{staff ? 'Chưa có dự án để chấm công.' : 'Thêm nhân viên và dự án để chấm công.'}</p> :
        <form className="crm-fields cc-shift-form" action={saveAttendance} key={row?.id ?? chosen}>
          <input type="hidden" name="id" value={row?.id ?? ''}/>
          <input type="hidden" name="work_day" value={dateLabel(chosen)}/>
          {own ? <p>Nhân viên: <strong>{own.code} · {own.name}</strong></p> :
            <label>Nhân viên<select name="employee_id" required defaultValue={row?.employee_id ?? person}><option value="">Chọn nhân viên</option>{employees.filter(item=>!item.archived_at || item.id === row?.employee_id).map(item=><option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}</select></label>}
          <label>Dự án<select name="order_id" required defaultValue={row?.order_id ?? ''}><option value="">Chọn dự án</option>{orders.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
          <ShiftPicker start={row?.start_time.slice(0,5)??'08:00'} finish={finish} rest={rest} extra={extra} end={extra?row!.end_time.slice(0,5):''}/>
          {row&&<button type="button" onClick={()=>launch(chosen)}>Thêm ca mới</button>}
        </form>}
    </section></AttendanceDialog>}
    {view!=='pay'&&<section className="crm-card crm-att-journal"  id="ca-lam">
      <div className="crm-toolbar"><div><h2>Ca làm · {reportPeriod}</h2>
        <p>{rows.length} ca · Tăng ca {hours(rows.reduce((sum,item)=>sum+attendancePay(item).extraMinutes,0))} giờ</p>
      </div><div className="crm-action-group">
        {!staff && <LaborPrintButton project="Các dự án trong danh sách" day={range.active ? [range.start && dateLabel(range.start),range.end && dateLabel(range.end)].filter(Boolean).join(' – ') : dateLabel(chosen)}
          code="Chấm công" details={defaultSheet} gross={0} tax={0} shifts={reportShifts}/>}
        <button className="button compact outline" onClick={()=>launch(chosen)}>Ghi ca</button>
      </div></div>
      <div className="crm-action-group">
        <Link className="button compact outline" href="/crm/cham-cong?period=week#ca-lam">Tuần này</Link>
        <button className="button compact outline" onClick={()=>change('month')}>Cả tháng</button>
        {range.active&&<button className="button compact outline" onClick={()=>change('day')}>Xem ngày đã chọn</button>}
      </div>
      <form className="crm-filter crm-time-filter" action="/crm/cham-cong#ca-lam">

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
              <td data-label="Thao tác"><button type="button" className="crm-expense-icon" aria-label="Sửa ca làm" title="Sửa ca làm" onClick={()=>launch(item.work_day,item.id)}><ActionIcon kind="edit"/></button></td>
            </>}
          </tr>;
        })}
      </tbody></table></div> : <p>Chưa có ca làm trong thời gian đã chọn.</p>}
    </section>}
  </div>;
}
