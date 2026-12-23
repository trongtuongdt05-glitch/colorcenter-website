'use client';

import { ActionIcon, ExcelLink } from './action-icon';
import { useActionState, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { deleteExpense } from './actions';
import { saveExpenseSheet } from './expense-sheet-actions';
import { DateField } from './fields';
import { dateLabel } from './model';
import { defaultSheet, sheetMoney as currency, materialAmount, overtimeRate, sheetTotals, wage, type ExpenseSheet, type SheetDetails } from './expense-sheet-model';

type ProjectOption = {id:string; title:string; order_code?:string};

function Num({label,value,change,step=1,max=1_000_000_000_000,placeholder,money = false, error}: {
  label:string;value:number|null;change:(value:number|null)=>void;step?:number;max?:number;placeholder?:string;money?:boolean;error?:string;
}) {
  const [fraction, setFraction] = useState('');
  const numeric = value ?? 0;
  const ending = step < 1 && fraction && Number(fraction) === numeric ? fraction : String(value ?? '');
  const [whole, decimal] = ending.split('.');
  const formatted = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (decimal === undefined ? '' : '.' + decimal);

  const input = <input aria-invalid={Boolean(error)} aria-label={label} type="text" inputMode={step === 1 ? 'numeric' : 'decimal'} value={formatted}
    onBlur={()=>setFraction('')} placeholder={placeholder}
    onChange={event=>{
      const raw = event.currentTarget.value.replaceAll(',','');
      const precision = step === .001 ? 3 : step === 1 ? 0 : 2;
      if (!(precision ? new RegExp(`^\\d*(?:\\.\\d{0,${precision}})?$`) : /^\d*$/).test(raw)) return;
      const next = raw === '' ? null : Number(raw);
      if (next !== null && (!Number.isFinite(next) || next > max)) return;
      setFraction(raw);
      change(next);
    }}/>;
  return <>{money ? <span className="crm-sheet-money-input">{input}<span aria-hidden="true">đ</span></span> : input}{error && <small className="crm-sheet-error">{error}</small>}</>;
}

function AddRow({label,disabled,onClick}: {label:string;disabled:boolean;onClick:()=>void}) {
  return <button type="button" className="button compact outline" disabled={disabled} onClick={onClick}>+ {label}</button>;
}

function SaveSheet() {
  const {pending} = useFormStatus();
  return <button className="button" disabled={pending}>{pending ? 'Đang lưu…' : 'Lưu phiếu chi'}</button>;
}

export function ExpenseSheetForm({id,today,orders,sheet,initialProjectId,onProjectChange,dateSuffix,projectTotals,projectEntries,legacyUnavailable}: {id:string;today:string;orders:ProjectOption[];sheet?:ExpenseSheet;initialProjectId?:string;onProjectChange:(id:string)=>void;dateSuffix:string;projectTotals:Record<string,{spent:number;advance:number;balance:number;count:number}>;projectEntries:Record<string,{id:string;day:string;label:string;amount:number;legacy?:boolean;locked?:boolean}[]>;legacyUnavailable:boolean}) {
  const [state, action] = useActionState(saveExpenseSheet,{});
  const [orderId,setOrderId] = useState(sheet?.order_id ?? initialProjectId ?? '');
  const saved = projectTotals[orderId] ?? {spent:0,advance:0,balance:0,count:0};
  const entries = projectEntries[orderId] ?? [];
  const errorAt = (path:string) => state.fields?.[path];
  const [details, setDetails] = useState(() => sheet ? {
    ...sheet.details,
    advances:sheet.details.advances.map(row=>({...row,day:dateLabel(row.day)})),
  } : defaultSheet);
  const totals = sheetTotals(details);
  function set<K extends keyof SheetDetails>(key:K,value:SheetDetails[K]) {
    setDetails(previous=>({...previous,[key]:value}));
  }
  function setRow<K extends 'materials'|'labor'|'advances'>(key:K,index:number,patch:Partial<SheetDetails[K][number]>) {
    setDetails(previous=>({...previous,[key]:previous[key].map((row,i)=>i===index ? {...row,...patch} : row)}));
  }
  function remove(key:'materials'|'labor'|'advances',index:number) {
    setDetails(previous=>({...previous,[key]:previous[key].filter((_,i)=>i!==index)}));
  }

  return <>
    {entries.filter(entry=>entry.legacy && !entry.locked).map(entry=><form key={entry.id}
      id={`crm-delete-legacy-${id}-${entry.id}`} action={deleteExpense} hidden>
      <input type="hidden" name="id" value={entry.id}/>
    </form>)}
    <form action={action} className="crm-sheet-form">
    <input type="hidden" name="id" value={id}/>
    <input type="hidden" name="revision" value={sheet?.revision ?? ''}/>
    <input type="hidden" name="details" value={JSON.stringify(details)}/>
    <div className="crm-sheet-layout">
    <div className="crm-stack crm-sheet-editor">
    <div className="crm-fields crm-sheet-meta">
      <label>Dự án<select name="order_id" required aria-invalid={Boolean(errorAt('order_id'))} value={orderId} onChange={event=>{setOrderId(event.currentTarget.value);onProjectChange(event.currentTarget.value);}}>
        <option value="" disabled>Chọn dự án</option>
        {orders.map(order=><option value={order.id} key={order.id}>{order.order_code ? order.order_code + ' · ' : ''}{order.title}</option>)}
      </select>{errorAt('order_id') && <small className="crm-sheet-error">{errorAt('order_id')}</small>}</label>
      <div><DateField name="expense_day" label="Ngày lập phiếu" initial={sheet?.expense_day ?? today} required/>{errorAt('expense_day') && <small className="crm-sheet-error">{errorAt('expense_day')}</small>}</div>
    </div>
    {orderId && <section className="crm-expense-snapshot" aria-live="polite">
      <div className="crm-toolbar"><h3>{dateSuffix ? 'Số liệu dự án trong khoảng đã lọc' : 'Số liệu dự án đã ghi nhận'}</h3><div className="crm-action-group"><a className="button compact outline" href="#phieu-da-luu">Xem chứng từ</a><ExcelLink href={`/crm/export?type=expenses&order=${encodeURIComponent(orderId)}${dateSuffix}`}/></div></div>
      {legacyUnavailable ? <p role="status">Chưa tải đủ dữ liệu chi phí dự án.</p> : <dl>
        <div><dt>Đã chi</dt><dd>{currency(saved.spent)}</dd></div>
        <div><dt>Đã tạm ứng</dt><dd>{currency(saved.advance)}</dd></div>
        <div><dt>Tồn quỹ</dt><dd data-negative={saved.balance < 0}>{currency(saved.balance)}</dd></div>
        <div><dt>Số chứng từ chi</dt><dd>{saved.count}</dd></div>
      </dl>}
      <details key={orderId} className="crm-expense-history" open>
        <summary>Các khoản đã chi ({entries.length})</summary>
        {entries.length ? <ul>{entries.map(entry=><li key={entry.id}><span>{entry.label} · {dateLabel(entry.day)}</span><div className="crm-action-group">
          <strong>{currency(entry.amount)}</strong>
          {entry.legacy && (entry.locked ? <small>Khóa chỉnh sửa</small> : <button type="submit"
            className="crm-expense-icon crm-expense-delete" form={`crm-delete-legacy-${id}-${entry.id}`}
            aria-label={`Xóa chi phí ngày ${dateLabel(entry.day)}`} title="Xóa chi phí lịch sử"
            onClick={event=>{
              if (!window.confirm(`Xóa khoản chi ${currency(entry.amount)} ngày ${dateLabel(entry.day)}?`)) event.preventDefault();
            }}><ActionIcon kind="delete"/></button>)}
        </div></li>)}</ul>
          : <p> {dateSuffix ? 'Không có khoản chi trong khoảng ngày này.' : 'Chưa có khoản chi được ghi nhận cho dự án đã chọn.'}</p>}
      </details>
    </section>}
    <details className="crm-sheet-settings"><summary>Cấu hình phiếu <span>{details.vat}% VAT · {details.pit}% TNCN · ×{details.overtimeFactor} tăng ca</span></summary>
      <div className="crm-fields">
        <label>VAT vật tư (%)<Num label="VAT vật tư (%)" value={details.vat} step={.01} max={100} change={value=>set('vat',value??0)}/></label>
        <label>TNCN (%)<Num label="TNCN (%)" value={details.pit} step={.01} max={100} change={value=>set('pit',value??0)}/></label>
        <label>Hệ số tăng ca<Num label="Hệ số tăng ca" value={details.overtimeFactor} step={.01} max={10} change={value=>set('overtimeFactor',value??0)}/></label>
      </div>
    </details>

    <section className="crm-sheet-block"><h3>Vật tư <span>VAT {details.vat}%</span></h3>
      {details.materials.map((row,i)=><div className="crm-sheet-row" key={i}>
        <label>Hạng mục<input required value={row.item} maxLength={160} onChange={e=>setRow('materials',i,{item:e.currentTarget.value})}/>{errorAt(`materials.${i}.item`) && <small className="crm-sheet-error">{errorAt(`materials.${i}.item`)}</small>}</label>
        <label>Số lượng<Num label="Số lượng" error={errorAt(`materials.${i}.quantity`)} value={row.quantity} step={.001} max={10000} change={value=>setRow('materials',i,{quantity:value??0})}/></label>
        <label>Đơn giá<Num money label="Đơn giá vật tư" value={row.unitPrice} change={value=>setRow('materials',i,{unitPrice:value??0})}/></label>
        <label>Ghi chú<input value={row.note} maxLength={500} onChange={e=>setRow('materials',i,{note:e.currentTarget.value})}/></label>
        <div className="crm-sheet-line-total"><span>Thành tiền</span><strong>{currency(materialAmount(row))}</strong><button type="button" className="crm-expense-icon crm-expense-delete" aria-label="Bỏ dòng" title="Bỏ dòng" onClick={()=>remove('materials',i)}><ActionIcon kind="delete"/></button></div>
      </div>)}
      <div className="crm-sheet-subtotal"><AddRow label="Thêm vật tư" disabled={details.materials.length>=50} onClick={()=>set('materials',[...details.materials,{item:'',quantity:1,unitPrice:0,note:''}])}/>
        <span>TT vật tư gồm VAT <strong>{currency(totals.material+totals.vat)}</strong></span>
      </div>
    </section>

    <section className="crm-sheet-block"><h3>Nhân công <span>TNCN {details.pit}%</span></h3>
      {details.labor.map((row,i)=>{
        const pay = wage(row,details.overtimeFactor);
        return <div className="crm-sheet-row" key={i}>
          <label>Nhân viên<input required value={row.name} maxLength={160} onChange={e=>setRow('labor',i,{name:e.currentTarget.value})}/>{errorAt(`labor.${i}.name`) && <small className="crm-sheet-error">{errorAt(`labor.${i}.name`)}</small>}</label>
          <label>Ngày công<Num label="Ngày công" value={row.days} step={.01} max={10000} change={value=>setRow('labor',i,{days:value??0})}/></label>
          <label>Đơn giá công<Num money label="Đơn giá công" value={row.dailyRate} change={value=>setRow('labor',i,{dailyRate:value??0})}/></label>
          <label>Tăng ca (công)<Num label="Số công tăng ca" value={row.overtime} step={.01} max={10000} change={value=>setRow('labor',i,{overtime:value??0})}/></label>
          <label>Đơn giá tăng ca<Num money label="Đơn giá tăng ca" value={row.overtimeRate} placeholder={currency(overtimeRate(row,details.overtimeFactor)).replace(/ đ$/,"")} error={errorAt(`labor.${i}.overtimeRate`)} change={value=>setRow('labor',i,{overtimeRate:value})}/></label>
          <div className="crm-sheet-line-total"><span>Công {currency(pay.base)} · Tăng ca {currency(pay.extra)}</span><strong>Tổng lương {currency(pay.gross)}</strong><button type="button" className="crm-expense-icon crm-expense-delete" aria-label="Bỏ dòng" title="Bỏ dòng" onClick={()=>remove('labor',i)}><ActionIcon kind="delete"/></button></div>
        </div>;
      })}
      <div className="crm-sheet-subtotal"><AddRow label="Thêm nhân công" disabled={details.labor.length>=50} onClick={()=>set('labor',[...details.labor,{name:'',days:1,dailyRate:0,overtime:0,overtimeRate:null}])}/>
        <span>TT nhân công <strong>{currency(totals.labor)}</strong></span>
      </div>
    </section>

    <section className="crm-sheet-block"><h3>Tạm ứng</h3>
      {details.advances.map((row,i)=><div className="crm-sheet-row" key={i}>
        <label>Ngày<input type="text" inputMode="numeric" placeholder="dd/mm/yyyy" maxLength={10} required value={row.day}
          onChange={event=>{
            const digits = event.currentTarget.value.replace(/\D/g,'').slice(0,8);
            const day = [digits.slice(0,2),digits.slice(2,4),digits.slice(4)].filter(Boolean).join('/');
            setRow('advances',i,{day});
          }}/>{errorAt(`advances.${i}.day`) && <small className="crm-sheet-error">{errorAt(`advances.${i}.day`)}</small>}</label>
        <label>Số tiền<Num money label="Số tiền tạm ứng" error={errorAt(`advances.${i}.amount`)} value={row.amount} change={value=>setRow('advances',i,{amount:value??0})}/></label>
        <label>Ghi chú<input maxLength={500} value={row.note} onChange={e=>setRow('advances',i,{note:e.currentTarget.value})}/></label>
        <div className="crm-sheet-line-total"><button type="button" className="crm-expense-icon crm-expense-delete" aria-label="Bỏ dòng" title="Bỏ dòng" onClick={()=>remove('advances',i)}><ActionIcon kind="delete"/></button></div>
      </div>)}
      <AddRow label="Thêm tạm ứng" disabled={details.advances.length>=50} onClick={()=>set('advances',[...details.advances,{day:dateLabel(today),amount:0,note:''}])}/>
    </section>

    </div>
    <aside className="crm-sheet-sidebar" aria-labelledby="sheet-summary-title">
    <h3 id="sheet-summary-title">Tổng hợp phiếu</h3>
    <dl className="crm-sheet-summary">
      {[
        ['VAT vật tư',totals.vat], ['TNCN giữ lại',totals.pit], ['Lương sau TNCN',totals.labor-totals.pit],
        ['Tổng chi',totals.spent], ['Tổng tạm ứng',totals.advance], ['Tồn quỹ',totals.balance],
      ].map(([label,value])=><div key={label} data-key={label === 'Tổng chi' || label === 'Tổng tạm ứng'} data-negative={label === 'Tồn quỹ' && totals.balance < 0}><dt>{label}</dt><dd>{currency(Number(value))}</dd></div>)}
    </dl>
    {state.message && <p className="crm-sheet-error" role="alert">{state.message}</p>}
    <div className="crm-sheet-save"><SaveSheet/></div>
    </aside>
    </div>
    </form>
  </>;
}
