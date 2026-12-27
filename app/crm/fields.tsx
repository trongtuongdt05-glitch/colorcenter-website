'use client';
import { clock24Pattern, type Employee } from './operations-model';
import { readCrew, writeCrew } from './crew';
import { ActionIcon } from './action-icon';

import { useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { areaExpenseTotal, expenseArea, parseDimension, currency, dateLabel, installationEnd, parseDisplayDate } from './model';

export function DateField({name, initial, label, required, onValue, displayValue, onDisplayChange}: {
  name?:string; initial?:string|null; label:string; required?:boolean; onValue?:(iso:string|null)=>void;
  displayValue?:string; onDisplayChange?:(value:string)=>void;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [localValue, setValue] = useState(initial ? dateLabel(initial) : '');
  const value = displayValue ?? localValue;
  useEffect(()=>{
    field.current?.setCustomValidity(value && !parseDisplayDate(value) ? 'Nhập ngày hợp lệ theo định dạng dd/mm/yyyy.' : '');
  },[value]);
  function change(next:string) {
    if (displayValue === undefined) setValue(next);
    onDisplayChange?.(next);
    onValue?.(parseDisplayDate(next));
  }
  return <div className="crm-date-field">
    <label>{label}
      <input ref={field} name={name} value={value} placeholder="dd/mm/yyyy" inputMode="numeric" required={required}
        pattern={String.raw`[0-9]{2}\/[0-9]{2}\/[0-9]{4}`} maxLength={10} onChange={event => {
          const input = event.currentTarget;
          const digits = input.value.replace(/\D/g, '').slice(0,8);
          const next = [digits.slice(0,2),digits.slice(2,4),digits.slice(4)].filter(Boolean).join('/');
          input.setCustomValidity(next && !parseDisplayDate(next) ? 'Nhập ngày hợp lệ theo định dạng dd/mm/yyyy.' : '');
          change(next);
        }}/>
    </label>
    <div className="crm-picker">
      <input type="date" ref={picker} tabIndex={-1} aria-hidden="true" value={parseDisplayDate(value) ?? ''}
        onChange={event => {
          field.current?.setCustomValidity('');
          change(event.currentTarget.value ? dateLabel(event.currentTarget.value) : '');
        }}/>
      <button type="button" aria-label={`Chọn ${label.toLowerCase()} trên lịch`} onClick={() => {
        try {
          picker.current?.showPicker();
        } catch {
          picker.current?.focus();
        }
      }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4m8-4v4M3 10h18"/></svg>
      </button>
    </div>
  </div>;
}

export function MoneyField({label, initial, name = "amount", onValue}: {label:string; initial?:number; name?:string; onValue?:(value:number)=>void}) {
  const [digits, setDigits] = useState(initial == null ? '' : String(initial));
  return <label>{label}<input name={name} inputMode="numeric" required placeholder="100,000"
    value={digits.replace(/\B(?=(\d{3})+(?!\d))/g,',')} onChange={event => {
      const next = event.currentTarget.value.replace(/\D/g,'').slice(0,13);
      setDigits(next);
      onValue?.(Number(next));
    }}/></label>;
}

export function ScheduleFields({start, duration}: {start?:string|null; duration:string}) {
  const [first, setFirst] = useState(start ?? null);
  const [days, setDays] = useState(duration);
  const end = first ? installationEnd(first, Number(days)) : null;
  return <>
    <DateField name="install_day" initial={start} label="Ngày bắt đầu thi công" required={Boolean(days)} onValue={setFirst}/>
    <label>Số ngày thi công<input name="install_duration" type="number" min={1} max={3650} step={1} value={days}
      required={Boolean(first)} onChange={event=>setDays(event.currentTarget.value)}/></label>
    <div className="crm-calculated"><span>Hạn bàn giao</span><output aria-live="polite">{end ? dateLabel(end) : '—'}</output></div>
  </>;
}

const squareMetres = new Intl.NumberFormat('vi-VN', {maximumFractionDigits:6});

export function ExpenseSizeFields({initialWidth, initialHeight, initialPrice}: {
  initialWidth?:number|null; initialHeight?:number|null; initialPrice?:number;
}) {
  const [width, setWidth] = useState(initialWidth == null ? '' : String(initialWidth));
  const [height, setHeight] = useState(initialHeight == null ? '' : String(initialHeight));
  const [price, setPrice] = useState(initialPrice ?? 0);
  const w = parseDimension(width);
  const h = parseDimension(height);
  const area = w && h ? expenseArea(w, h) : null;
  const total = w && h && price ? areaExpenseTotal(price, w, h) : null;

  return <>
    <label>Chiều rộng W (m)
      <input name="width_m" inputMode="decimal" required maxLength={8} placeholder="1,2" value={width} onChange={event=>setWidth(event.currentTarget.value)}/>
    </label>
    <label>Chiều cao H (m)
      <input name="height_m" inputMode="decimal" required maxLength={8} placeholder="0,8" value={height} onChange={event=>setHeight(event.currentTarget.value)}/>
    </label>
    <MoneyField name="unit_price" label="Đơn giá (đ/m²)" initial={initialPrice} onValue={setPrice}/>
    <div className="crm-calculated"><span>Diện tích</span><output>{area === null ? '—' : squareMetres.format(area) + ' m²'}</output></div>
    <div className="crm-calculated"><span>Tổng tiền</span><output>{total === null ? '—' : currency(total)}</output></div>
  </>;
}

export function OrderSubmit({editing}: {editing:boolean}) {
  const {pending} = useFormStatus();
  return <button type="submit" className="button" disabled={pending}>
    {pending ? 'Đang lưu đơn…' : editing ? 'Lưu thay đổi' : 'Tạo đơn'}
  </button>;
}

export function CrewFields({initial,employees=[]}: {initial?:string;employees?:Employee[]}) {
  const [rows, setRows] = useState(() => initial ? readCrew(initial).map(row=>({
    name:row.name, employeeId:row.employeeId ?? '', commission:row.commission === null ? '' : String(row.commission),
  })) : [{name:'',commission:'',employeeId:''}]);
  const update = (index:number, patch:Partial<(typeof rows)[number]>) =>
    setRows(previous=>previous.map((row,i)=>i === index ? {...row,...patch} : row));
  return <fieldset className="crm-full crm-crew-fields">
    <legend>Thợ thi công</legend>
    <input type="hidden" name="crew" value={writeCrew(rows.map(row=>({
      name:row.name, employeeId:row.employeeId || undefined, commission:row.commission === '' ? null : Number(row.commission),
    })))}/>
    {rows.map((row,index)=><div className="crm-crew-row" key={index}>
      <div>{employees.length > 0 && <label>Chọn từ danh sách nhân viên<select value={row.employeeId} onChange={event=>{
        const employee = employees.find(item=>item.id === event.currentTarget.value);
        update(index,employee ? {employeeId:employee.id,name:employee.name} : {employeeId:''});
      }}><option value="">Nhập tên thủ công</option>
        {employees.map(employee=><option key={employee.id} value={employee.id}>{employee.code} · {employee.name}</option>)}
      </select></label>}
      <label>Tên thợ<input aria-label={`Tên thợ ${index + 1}`} placeholder="Tên thợ thi công" maxLength={160} value={row.name}
        required={row.commission !== ''} readOnly={Boolean(row.employeeId && employees.length)} onChange={event=>update(index,{name:event.currentTarget.value,employeeId:''})}/></label></div>
      <label>Hoa hồng (%)<input aria-label={`Hoa hồng thợ ${index + 1} (%)`} type="number" min="0" max="100" step=".01"
        value={row.commission} onChange={event=>update(index,{commission:event.currentTarget.value})}/></label>
      <button type="button" className="plain" onClick={()=>setRows(previous=>previous.filter((_,i)=>i!==index))}>Bỏ</button>
    </div>)}
    <button type="button" className="button outline compact" disabled={rows.length>=18} onClick={()=>setRows(previous=>[...previous,{name:'',commission:'',employeeId:''}])}>+ Thêm thợ</button>
  </fieldset>;
}

export function DeletePaymentButton() {
  const {pending} = useFormStatus();
  return <button type="submit" className="crm-expense-icon crm-expense-delete" title="Xóa khoản thu" disabled={pending} onClick={event=>{
    if (!window.confirm('Xóa khoản thu này? Công nợ dự án sẽ được tính lại.')) event.preventDefault();
  }}><ActionIcon kind="delete"/><span className="crm-sr-only">{pending ? 'Đang xóa…' : 'Xóa khoản thu'}</span></button>;
}

export function TimeField({label,name,value,initial,required,onChange}: {
  label:string;name?:string;value?:string;initial?:string;required?:boolean;onChange?:(value:string)=>void;
}) {
  return <label>{label}<input type="text" name={name} value={value} defaultValue={initial}
    placeholder="HH:mm" title="Giờ 24 tiếng, ví dụ 18:30" pattern={clock24Pattern}
    maxLength={5} autoComplete="off" required={required}
    onChange={onChange ? event=>onChange(event.currentTarget.value) : undefined}/></label>;
}

const clockHours = Array.from({length:24},(_,hour)=>String(hour).padStart(2,'0'));
const clockMinutes = Array.from({length:60},(_,minute)=>String(minute).padStart(2,'0'));

export function TimeSelect({label,value,required,onChange}: {
  label:string;value:string;required?:boolean;onChange:(value:string)=>void;
}) {
  const [hour='',minute=''] = value.split(':');
  const emit = (nextHour:string,nextMinute:string) => onChange(nextHour || nextMinute ? nextHour+':'+nextMinute : '');
  return <div className="crm-time-select" role="group" aria-label={label}>
    <span>{label}</span>
    <div>
      <select aria-label={label+' giờ'} value={hour} required={required || Boolean(minute)} onChange={event=>emit(event.currentTarget.value,minute)}>
        <option value="">Giờ</option>
        {clockHours.map(option=><option key={option}>{option}</option>)}
      </select>
      <span aria-hidden="true">:</span>
      <select aria-label={label+' phút'} value={minute} required={required || Boolean(hour)} onChange={event=>emit(hour,event.currentTarget.value)}>
        <option value="">Phút</option>
        {clockMinutes.map(option=><option key={option}>{option}</option>)}
      </select>
    </div>
  </div>;
}
