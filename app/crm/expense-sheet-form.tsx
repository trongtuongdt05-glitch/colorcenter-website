'use client';

import Link from 'next/link';
import { defaultOvertimeFactor, type Employee, type StockMaterial } from './operations-model';
import { ExpenseSheetPng } from './expense-sheet-png';
import { LaborPrintButton } from './labor-print-button';
import { ActionIcon, ExcelLink } from './action-icon';
import { useActionState, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { deleteExpense } from './actions';
import { saveExpenseSheet } from './expense-sheet-actions';
import { DateField, TimeSelect } from './fields';
import { dateLabel } from './model';
import { defaultSheet, areaQuantity, advanceWalletPreview, paymentSourceNames, type PaymentSource, sheetMoney as currency, materialAmount, materialAdvanceTotals, hoursBetween, overtimeEntryAmount, overtimeHourlyRate, overtimeHours, sheetTotals, wage, type ExpenseSheet, type OvertimeEntry, type SheetDetails } from './expense-sheet-model';

type ProjectOption = {id:string; title:string; order_code?:string; crewNames?:string[]};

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
      const entered = event.currentTarget.value;
      const raw = money && /^\d{1,3}(?:\.\d{3})+$/.test(entered) ? entered.replaceAll('.','') : entered.replaceAll(',','');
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

export function ExpenseSheetForm({id,today,orders,materials,employees,walletBalances,sheet,initialProjectId,onProjectChange,dateSuffix,projectTotals,projectEntries,attendanceSheets,legacyUnavailable}: {id:string;today:string;orders:ProjectOption[];materials:StockMaterial[];employees:Pick<Employee,'id'|'name'|'code'|'daily_rate'>[];walletBalances:Record<string,number>|null;sheet?:ExpenseSheet;initialProjectId?:string;onProjectChange:(id:string)=>void;dateSuffix:string;projectTotals:Record<string,{spent:number;advance:number;balance:number;count:number}>;projectEntries:Record<string,{id:string;day:string;label:string;amount:number;legacy?:boolean;locked?:boolean}[]>;attendanceSheets:ExpenseSheet[];legacyUnavailable:boolean}) {
  const [state, action] = useActionState(saveExpenseSheet,{});
  const [orderId,setOrderId] = useState(sheet?.order_id ?? initialProjectId ?? '');
  const saved = projectTotals[orderId] ?? {spent:0,advance:0,balance:0,count:0};
  const entries = projectEntries[orderId] ?? [];
  const syncedLabor = attendanceSheets.filter(sheet=>sheet.order_id===orderId);
  const errorAt = (path:string) => state.fields?.[path];
  const [details, setDetails] = useState(() => sheet ? {
    ...sheet.details,
    overtimeFactor:defaultOvertimeFactor,
    labor:sheet.details.labor.map(row=>({...row,workDay:dateLabel(row.workDay ?? sheet.expense_day),
      overtimeEntries:row.overtimeEntries?.map(entry=>({...entry,day:dateLabel(entry.day),rate:entry.start || entry.end ? null : entry.rate}))})),
    advances:sheet.details.advances.map(row=>({...row,day:dateLabel(row.day)})),
  } : defaultSheet);
  const totals = sheetTotals(details);
  const selectedSource = details.payment?.source ?? '';
  const sourceEmployee = details.payment?.employeeId ?? '';
  const wallet = sourceEmployee && walletBalances && selectedSource === 'advance'
    ? advanceWalletPreview(walletBalances[sourceEmployee] ?? 0,sourceEmployee,details,sheet?.details) : null;
  const materialFund = materialAdvanceTotals(details);
  const project = orders.find(order=>order.id===orderId);
  const projectName = project?.title ?? '';
  const [printDay,setPrintDay] = useState<string|null>(sheet?.expense_day ?? today);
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
    <div className="crm-sheet-titlebar">
      <h2>{sheet ? 'Sửa phiếu chi' : 'Lập phiếu chi'}</h2>
      <div className="crm-action-group">
        {sheet && <Link className="button compact outline" href={`/crm?tab=expenses${dateSuffix}#phieu-chi`}>Lập phiếu mới</Link>}
    <details className="crm-sheet-settings crm-sheet-config">
      <summary aria-label="Cấu hình phiếu" title="Cấu hình phiếu"><ActionIcon kind="settings"/> Cấu hình</summary>
      <div className="crm-sheet-config-panel">
        <h3>Cấu hình phiếu</h3>
        <div className="crm-fields">
          <label>VAT vật tư (%)<Num label="VAT vật tư (%)" value={details.vat} step={.01} max={100} change={value=>set('vat',value??0)}/></label>
          <label>TNCN nhân công (%)<Num label="TNCN nhân công (%)" value={details.pit} step={.01} max={100} change={value=>set('pit',value??0)}/></label>
          <p>Đơn giá tăng ca = đơn giá công ÷ 8 × 1,5.</p>
        </div>
      </div>
    </details>
      </div>
    </div>
    <div className="crm-sheet-layout crm-sheet-layout-wide">
    <div className="crm-stack crm-sheet-editor">
    <div className="crm-fields crm-sheet-meta">
      <label>Dự án<select name="order_id" required aria-invalid={Boolean(errorAt('order_id'))} value={orderId} onChange={event=>{setOrderId(event.currentTarget.value);onProjectChange(event.currentTarget.value);}}>
        <option value="" disabled>Chọn dự án</option>
        {orders.map(order=><option value={order.id} key={order.id}>{order.order_code ? order.order_code + ' · ' : ''}{order.title}</option>)}
      </select>{errorAt('order_id') && <small className="crm-sheet-error">{errorAt('order_id')}</small>}</label>
      <div><DateField name="expense_day" label="Ngày lập phiếu" initial={sheet?.expense_day ?? today} onValue={setPrintDay} required/>{errorAt('expense_day') && <small className="crm-sheet-error">{errorAt('expense_day')}</small>}</div>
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


    <div className="crm-voucher-pair">
    <div className="crm-voucher-group crm-voucher-material">
    <section className="crm-sheet-block crm-material-voucher">
      <div className="crm-toolbar crm-voucher-title"><h3><ActionIcon kind="stock"/> Phiếu chi vật tư</h3>{sheet && <div className="crm-action-group">
        <ExpenseSheetPng sheet={sheet} project={projectName} scope="materials"/>
        <ExcelLink href={`/crm/export?type=materials&order=${sheet.order_id}&sheet=${sheet.id}`}/>
      </div>}</div>
      <p className="crm-filter-note">Chọn mã vật tư để tự trừ tồn kho khi lưu phiếu.</p>
      {details.materials.some(r=>!r.materialId && r.item.trim()) && <p className="cc-note">Vật tư nhập tay chỉ ghi chi phí. Chọn mã vật tư để tự trừ kho.</p>}
      {sheet?.inventory_tracked === false && details.materials.some(row=>row.materialId) &&
        <p className="crm-alert">Phiếu cũ chưa ghi nhận xuất kho. Khi lưu lại, hệ thống sẽ trừ toàn bộ số lượng có mã vật tư trên phiếu.</p>}
      {details.materials.map((row,i)=><div className="crm-sheet-row" key={i}>
        {(materials.length > 0 || row.materialId) && <label>Chọn mã vật tư<select value={row.materialId ?? ''} onChange={event=>{
          const material = materials.find(item=>item.id === event.currentTarget.value);
          setRow('materials',i,material
            ? {materialId:material.id,area:undefined,item:`${material.code} · ${material.name}`,unitPrice:material.unit_price}
            : {materialId:undefined});
        }}><option value="">Nhập thủ công</option>{materials.map(item=><option key={item.id} value={item.id}>{item.code} · {item.name} (tồn {item.stock} {item.unit})</option>)}{row.materialId && !materials.some(item=>item.id===row.materialId) && <option value={row.materialId}>{row.item} (đã lưu trữ)</option>}
        </select></label>}
        <label>Hạng mục<input required value={row.item} maxLength={160} onChange={e=>setRow('materials',i,{item:e.currentTarget.value})}/>{errorAt(`materials.${i}.item`) && <small className="crm-sheet-error">{errorAt(`materials.${i}.item`)}</small>}</label>
        {!row.materialId && <label>Kiểu tính<select value={row.area ? 'area' : 'quantity'} onChange={e=>setRow('materials',i,e.currentTarget.value==='area'?{area:{width:1,height:1,pieces:1},quantity:1}:{area:undefined})}><option value="quantity">Theo số lượng</option><option value="area">Theo m²</option></select></label>}
        {row.area && <>{(['width','height','pieces'] as const).map(key=><label key={key}>{{width:'Rộng (m)',height:'Cao (m)',pieces:'Số tấm'}[key]}<Num label={key} value={row.area![key]} step={key==='pieces'?1:.001} max={10000} change={value=>{const area={...row.area!,[key]:value??0};setRow('materials',i,{area,quantity:areaQuantity(area)});}}/></label>)}<div>Diện tích: <strong>{row.quantity} m²</strong></div></>}
        {!row.area && <label>Số lượng<Num label="Số lượng" error={errorAt(`materials.${i}.quantity`)} value={row.quantity} step={.001} max={10000} change={value=>setRow('materials',i,{quantity:value??0})}/></label>}
        <label>Đơn giá<Num money label="Đơn giá vật tư" value={row.unitPrice} change={value=>setRow('materials',i,{unitPrice:value??0})}/></label>
        <div className="crm-sheet-line-total"><span>Thành tiền</span><strong>{currency(materialAmount(row))}</strong><button type="button" className="crm-expense-icon crm-expense-delete" aria-label="Bỏ dòng" title="Bỏ dòng" onClick={()=>remove('materials',i)}><ActionIcon kind="delete"/></button></div>
      </div>)}
      <div className="crm-sheet-subtotal"><AddRow label="Thêm vật tư" disabled={details.materials.length>=50} onClick={()=>set('materials',[...details.materials,{item:'',quantity:1,unitPrice:0,note:''}])}/>

      </div>
      <div className="crm-labor-income crm-material-totals">
        <div><span>Trước VAT</span><strong>{currency(totals.material)}</strong></div>
        <div className="crm-voucher-tax"><span>VAT {details.vat}%</span><strong>{currency(totals.vat)}</strong></div>
        <div><span>Sau VAT</span><strong>{currency(totals.material+totals.vat)}</strong></div>
      </div>
    </section>

    </div>

    <div className="crm-voucher-group crm-voucher-labor">
    <section className="crm-sheet-block crm-labor-voucher">
      <div className="crm-labor-header crm-voucher-title"><h3><ActionIcon kind="people"/> Phiếu chi nhân công</h3>
        {sheet && <ExpenseSheetPng sheet={sheet} project={projectName} scope="labor"/>}
      </div>
      {!details.labor.length && <p>Thêm nhân công để nhập ngày công và các ca tăng ca.</p>}
      {details.labor.map((row,i)=>{
        const pay = wage(row,details.overtimeFactor);
        const shifts = row.overtimeEntries ?? (row.overtime > 0 ? [{day:row.workDay ?? dateLabel(today),hours:overtimeHours(row),rate:null,note:''}] : []);
        function updateShifts(entries:OvertimeEntry[]) {setRow('labor',i,{overtimeEntries:entries});}
        return <article className="crm-labor-person" key={i}>
          <div className="crm-labor-base">
            <label>Chọn nhân viên<select value={row.employeeId ?? ''} onChange={event=>{
              const employee = employees.find(item=>item.id===event.currentTarget.value);
              setRow('labor',i,employee ? {employeeId:employee.id,name:employee.name,dailyRate:employee.daily_rate,overtimeRate:null,
                overtimeEntries:row.overtimeEntries?.map(entry=>({...entry,rate:null}))} : {employeeId:undefined});
            }}>
              <option value="">Nhập thủ công</option>
              {employees.map(employee=><option key={employee.id} value={employee.id}>{employee.code} · {employee.name}</option>)}
              {row.employeeId && !employees.some(employee=>employee.id===row.employeeId) &&
                <option value={row.employeeId}>{row.name} (ngoài danh sách)</option>}
            </select></label>
            <label>Tên nhân công<input placeholder="Nhập tên nhân công" autoComplete="off" required readOnly={Boolean(row.employeeId)}
              value={row.name} maxLength={160} onChange={event=>setRow('labor',i,{name:event.currentTarget.value})}/>
              {errorAt(`labor.${i}.name`) && <small className="crm-sheet-error">{errorAt(`labor.${i}.name`)}</small>}
            </label>
            <DateField label="Ngày thi công" required displayValue={row.workDay ?? ''} onDisplayChange={workDay=>setRow('labor',i,{workDay})}/>
            <label>Ngày công<Num label="Ngày công" value={row.days} step={.01} max={10000} change={value=>setRow('labor',i,{days:value??0})}/></label>
            <label>Đơn giá công<Num money label="Đơn giá công" value={row.dailyRate} change={value=>setRow('labor',i,{dailyRate:value??0})}/></label>
            <div><span>Tiền công</span><strong>{currency(pay.base)}</strong></div>
            <button type="button" className="crm-expense-icon crm-expense-delete" aria-label="Bỏ nhân công" onClick={()=>remove('labor',i)}><ActionIcon kind="delete"/></button>
          </div>
          <div className="crm-toolbar crm-labor-shift-head"><h4>Tăng ca</h4>
            <AddRow label="Thêm dòng" disabled={shifts.length>=50} onClick={()=>updateShifts([...shifts,{day:row.workDay ?? dateLabel(today),hours:0,rate:null,note:'',start:'',end:''}])}/>
          </div>
          <div className="crm-labor-shifts">
            {shifts.map((shift,j)=>{
              const change=(patch:Partial<OvertimeEntry>)=>updateShifts(shifts.map((entry,k)=>{
                if (j!==k) return entry;
                const updated = {...entry,...patch};
                const calculated = hoursBetween(updated.start,updated.end);
                return updated.start !== undefined || updated.end !== undefined
                  ? {...updated,hours:calculated ?? 0,rate:null} : updated;
              }));
              const usesClock = shift.start !== undefined || shift.end !== undefined;
              return <div className="crm-labor-shift" key={j}>
                <DateField label="Ngày tăng ca" required displayValue={shift.day} onDisplayChange={day=>change({day})}/>
                <TimeSelect label="Bắt đầu" value={shift.start ?? ''} required={usesClock} onChange={start=>change({start})}/>
                <TimeSelect label="Kết thúc" value={shift.end ?? ''} required={usesClock} onChange={end=>change({end})}/>
                {usesClock ? <div><span>Số giờ</span><strong>{hoursBetween(shift.start,shift.end)?.toFixed(2) ?? '—'}</strong>
                  {errorAt(`labor.${i}.overtimeEntries.${j}.hours`) && <small className="crm-sheet-error">{errorAt(`labor.${i}.overtimeEntries.${j}.hours`)}</small>}</div> : <label>Số giờ<Num label="Số giờ tăng ca" value={shift.hours} max={10000} step={.01} change={value=>change({hours:value??0})} error={errorAt(`labor.${i}.overtimeEntries.${j}.hours`)}/></label>}
                <div><span>Đơn giá/giờ</span><strong aria-live="polite">{currency(shift.rate ?? overtimeHourlyRate(row,details.overtimeFactor))}</strong>{!row.dailyRate && shift.rate == null && <small>Nhập đơn giá công để tính.</small>}</div>
                <div><span>Thành tiền</span><strong>{currency(row.overtimeEntries ? overtimeEntryAmount(shift,row,details.overtimeFactor) : pay.extra)}</strong></div>
                <label>Ghi chú<input maxLength={500} value={shift.note} onChange={e=>change({note:e.currentTarget.value})}/></label>
                <button type="button" className="crm-expense-icon crm-expense-delete" aria-label="Xóa dòng tăng ca" onClick={()=>updateShifts(shifts.filter((_,k)=>j!==k))}><ActionIcon kind="delete"/></button>
              </div>;
            })}
          </div>
          <div className="crm-toolbar crm-labor-shift-head"><h4>Phụ cấp</h4>
            <AddRow label="Thêm phụ cấp" disabled={(row.allowances?.length ?? 0)>=50} onClick={()=>setRow('labor',i,{allowances:[...(row.allowances ?? []),{description:'',amount:0}]})}/>
          </div>
          {(row.allowances ?? []).map((allowance,j)=>{
            const update=(patch:Partial<typeof allowance>)=>setRow('labor',i,{allowances:row.allowances?.map((item,k)=>j===k ? {...item,...patch} : item)});
            return <div className="crm-labor-shift" key={j}>
              <label>Mô tả<input required maxLength={160} value={allowance.description} onChange={event=>update({description:event.currentTarget.value})}/></label>
              <label>Số tiền<Num money label="Tiền phụ cấp" value={allowance.amount} change={amount=>update({amount:amount ?? 0})}/></label>
              <button type="button" className="crm-expense-icon crm-expense-delete" aria-label="Xóa phụ cấp" onClick={()=>setRow('labor',i,{allowances:row.allowances?.filter((_,k)=>k!==j)})}><ActionIcon kind="delete"/></button>
            </div>;
          })}
          <div className="crm-labor-subtotal"><span>Tăng ca <strong>{overtimeHours(row)} giờ · {currency(pay.extra)}</strong></span><span>Phụ cấp <strong>{currency(pay.allowance)}</strong></span><span>Thu nhập <strong>{currency(pay.gross)}</strong></span></div>
        </article>;
      })}
      <div className="crm-sheet-subtotal"><AddRow label="Thêm nhân công" disabled={details.labor.length>=50} onClick={()=>set('labor',[...details.labor,{name:'',days:1,dailyRate:0,overtime:0,overtimeRate:null,workDay:dateLabel(today),overtimeEntries:[]}])}/></div>
      <div className="crm-labor-income">
        <div><span>Tổng</span><strong>{currency(totals.labor)}</strong></div>
        <div className="crm-voucher-tax"><span>TNCN {details.pit}%</span><strong>{currency(totals.pit)}</strong></div>
        <div><span>Tổng sau TNCN</span><strong>{currency(totals.labor-totals.pit)}</strong></div>
      </div>
      <div className="crm-action-group crm-labor-actions">
        <LaborPrintButton project={projectName} day={printDay ? dateLabel(printDay) : ''}
          code={sheet ? sheet.id.slice(0,8).toUpperCase() : 'Bản tổng hợp'} details={details} gross={totals.labor} tax={totals.pit}
          shifts={syncedLabor.flatMap(item=>item.details.labor.map(row=>({row,factor:item.details.overtimeFactor,source:'Ca đã đồng bộ'})))}/>
        {sheet && <ExcelLink href={`/crm/export?type=labor&order=${sheet.order_id}&sheet=${sheet.id}`}/>}
      </div>
      {orderId && <details className="crm-attendance-expenses">
        <summary>Ca đã đồng bộ · {syncedLabor.length} · {currency(syncedLabor.reduce((sum,sheet)=>sum+sheetTotals(sheet.details).spent,0))}</summary>
        {syncedLabor.length ? <ul>{syncedLabor.map(sheet=><li key={sheet.id}>
          <Link href={`/crm?tab=attendance&edit=${sheet.details.attendanceId}`}>
            {sheet.details.labor[0]?.name || 'Ca làm'} · {dateLabel(sheet.expense_day)}
          </Link>
          <strong>{currency(sheetTotals(sheet.details).spent)}</strong>
        </li>)}</ul> : <p>Chưa có ca đồng bộ trong khoảng ngày đang xem.</p>}
      </details>}
    </section>
    </div>
    </div>

    <section className="crm-sheet-block crm-advance-section"><h3><ActionIcon kind="wallet"/> Tạm ứng</h3>
      <div className="crm-advance-metrics">
        <div><span>Tạm ứng vật tư</span><strong>{currency(materialFund.advance)}</strong></div>
        <div><span>Tồn quỹ vật tư</span><strong>{currency(materialFund.balance)}</strong></div>
      </div>
      {details.advances.map((row,i)=><div className="crm-sheet-row" key={i}>
        <label>Người tạm ứng<select required value={row.employeeId ?? (row.recipient ? 'legacy' : '')} onChange={event=>{
          const employee = employees.find(item=>item.id===event.currentTarget.value);
          setRow('advances',i,{employeeId:employee?.id,recipient:employee?.name ?? ''});
        }}>
          <option value="" disabled>Chọn nhân viên</option>
          {!row.employeeId && row.recipient && <option value="legacy">{row.recipient} (chưa liên kết)</option>}
          {row.employeeId && !employees.some(item=>item.id===row.employeeId) && <option value={row.employeeId}>{row.recipient || 'Nhân viên'} (đã lưu trữ)</option>}
          {employees.map(employee=><option key={employee.id} value={employee.id}>{employee.code} · {employee.name}</option>)}
        </select></label>
        <div><DateField label="Ngày tạm ứng" required displayValue={row.day} onDisplayChange={day=>setRow('advances',i,{day})}/>
          {errorAt(`advances.${i}.day`) && <small className="crm-sheet-error">{errorAt(`advances.${i}.day`)}</small>}</div>
        <label>Số tiền<Num money label="Số tiền tạm ứng" error={errorAt(`advances.${i}.amount`)} value={row.amount} change={value=>setRow('advances',i,{amount:value??0})}/></label>
        <label>Loại tạm ứng<select value={row.scope ?? ''} onChange={event=>setRow('advances',i,{scope:event.currentTarget.value === 'material' ? 'material' : undefined})}>
          <option value="">Tạm ứng chung</option><option value="material">Tạm ứng vật tư</option>
        </select></label>
        <label>Ghi chú<input maxLength={500} value={row.note} onChange={e=>setRow('advances',i,{note:e.currentTarget.value})}/></label>
        <div className="crm-sheet-line-total"><button type="button" className="crm-expense-icon crm-expense-delete" aria-label="Bỏ dòng" title="Bỏ dòng" onClick={()=>remove('advances',i)}><ActionIcon kind="delete"/></button></div>
      </div>)}
      <AddRow label="Thêm tạm ứng" disabled={details.advances.length>=50} onClick={()=>set('advances',[...details.advances,{day:dateLabel(today),amount:0,note:'',scope:'material'}])}/>
    </section>
    </div>
    <aside className="crm-sheet-sidebar" aria-labelledby="sheet-summary-title">
    <h3 id="sheet-summary-title">Tổng hợp phiếu</h3>
    <div className="crm-fields crm-payment-source">
      <label>Nguồn chi<select value={selectedSource} onChange={event=>{
        const source = event.currentTarget.value as PaymentSource | '';
        set('payment',source ? {source,employeeId:source === 'company' ? undefined : sourceEmployee || undefined,employeeName:source === 'company' ? undefined : details.payment?.employeeName} : undefined);
      }}>
        <option value="">Chưa phân loại</option>
        {Object.entries(paymentSourceNames).map(([value,label])=><option key={value} value={value}>{label}</option>)}
      </select></label>
      {(selectedSource === 'advance' || selectedSource === 'employee') && <label>Nhân viên thanh toán<select required value={sourceEmployee} onChange={event=>{
        const employee = employees.find(item=>item.id===event.currentTarget.value);
        set('payment',{source:selectedSource,employeeId:employee?.id,employeeName:employee?.name});
      }}>
        <option value="">Chọn nhân viên</option>
        {sourceEmployee && !employees.some(item=>item.id===sourceEmployee) &&
          <option value={sourceEmployee}>{details.payment?.employeeName ?? 'Nhân viên'} (đã lưu trữ)</option>}
        {employees.map(employee=><option key={employee.id} value={employee.id}>{employee.code} · {employee.name}</option>)}
      </select></label>}
    </div>
    {selectedSource === 'advance' && <section className="crm-wallet-preview" aria-label="Số dư quỹ nhân viên" aria-live="polite">
      <div className="crm-wallet-preview-title"><h4><ActionIcon kind="wallet"/> Quỹ nhân viên</h4>
        {sourceEmployee && <Link href={`/crm?tab=fund&employee=${encodeURIComponent(sourceEmployee)}`} target="_blank" rel="noopener">Xem sổ</Link>}
      </div>
      {!sourceEmployee ? <p>Chọn nhân viên để xem số dư.</p> : !wallet ? <p role="status">Chưa tải được số dư. Kiểm tra cập nhật cơ sở dữ liệu rồi thử lại.</p> :
      <dl>
        <div><dt>Số dư hiện tại</dt><dd>{currency(wallet.balance)}</dd></div>
        <div><dt>Chi từ phiếu này</dt><dd>{currency(wallet.debit)}</dd></div>
        {wallet.oldDebit > 0 && <div><dt>Chi đã tính ở bản lưu</dt><dd>{currency(wallet.oldDebit)}</dd></div>}
        {wallet.advanceChange !== 0 && <div><dt>Điều chỉnh tiền ứng</dt><dd>{currency(wallet.advanceChange)}</dd></div>}
        <div className="crm-wallet-preview-balance" data-negative={wallet.after < 0}><dt>Dự kiến sau khi lưu</dt><dd>{currency(wallet.after)}</dd></div>
      </dl>}
    </section>}
    {selectedSource === 'employee' && <p>Ghi nhận nhân viên chi hộ: <strong>{currency(totals.spent)}</strong></p>}
    <dl className="crm-sheet-summary">
      {[
        ['Tổng chi',totals.spent], ['Tạm ứng trên phiếu',totals.advance], ['Số dư riêng của phiếu',totals.balance],
      ].map(([label,value])=><div key={label} data-key={label === 'Tổng chi' || label === 'Tạm ứng trên phiếu'} data-negative={label === 'Số dư riêng của phiếu' && totals.balance < 0}><dt>{label}</dt><dd>{currency(Number(value))}</dd></div>)}
    </dl>
    {state.message && <p className="crm-sheet-error" role="alert">{state.message}</p>}
    <div className="crm-sheet-save"><SaveSheet/></div>
    </aside>
    </div>
    </form>
  </>;
}
