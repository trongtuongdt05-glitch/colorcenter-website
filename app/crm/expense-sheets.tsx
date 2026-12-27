'use client';

import { useState } from 'react';
import type { Employee, StockMaterial } from './operations-model';
import { readCrew } from './crew';
import Link from 'next/link';
import { DateRangeFields } from './date-range-fields';
import { crmDateRange } from './date-range';
import { ActionIcon, ExcelLink } from './action-icon';
import { expenseProjectTotals } from './expense-projects';
import { ExpenseSheetPng } from './expense-sheet-png';
import { ExpenseSheetForm } from './expense-sheet-form';
import { deleteExpense } from './actions';
import { deleteExpenseSheet } from './expense-sheet-actions';
import { DeleteExpenseButton } from './delete-expense-button';
import { expenseSheetTitle, sheetTotals, sheetMoney as currency, type ExpenseSheet } from './expense-sheet-model';
import { dateLabel, expenseAmounts, type Expense, type Order } from './model';

export function ExpenseSheets({orders,materials,employees,sheets,expenses,legacyUnavailable,today,selectedId,projectId,from,to,newId,showAll,lockedProjects,walletBalances}: {
  orders:Order[]; materials:StockMaterial[]; employees:Pick<Employee,'id'|'name'|'code'>[]; sheets:ExpenseSheet[]; expenses:Expense[]; legacyUnavailable:boolean; today:string;
  selectedId?:string; projectId?:string; from?:string; to?:string; newId:string; showAll:boolean; walletBalances:Record<string,number>|null; lockedProjects:ReadonlySet<string>;
}) {
  const range = crmDateRange(from,to);
  const selected = sheets.find(sheet=>sheet.id===selectedId);
  const lockedEdit = selected && (lockedProjects.has(selected.order_id) || selected.details.attendanceId);
  const projects = orders.filter(order=>!selected || !lockedProjects.has(order.id)).map(({id,title,order_code,crew})=>({id,title,order_code,crewNames:[...new Set(readCrew(crew).map(worker=>worker.name))]}));
  const names = new Map(orders.map(order=>[order.id,order.title]));
  const initialProjectId = projectId && names.has(projectId) ? projectId : undefined;
  const [activeProject,setActiveProject] = useState(selected?.order_id ?? initialProjectId ?? '');
  const dateSuffix = range.active ? '&' + range.query : '';
  const periodSheets = sheets.filter(sheet => range.includes(sheet.expense_day));
  const attendanceSheets = periodSheets.filter(sheet=>sheet.details.attendanceId).sort((a,b)=>b.expense_day.localeCompare(a.expense_day));
  const periodExpenses = expenses.filter(expense => range.includes(expense.expense_day));
  const projectTotals = Object.fromEntries(expenseProjectTotals(periodSheets, periodExpenses));
  const projectEntries: Record<string, {id:string;day:string;label:string;amount:number;legacy?:boolean;locked?:boolean}[]> = {};
  for (const sheet of periodSheets) (projectEntries[sheet.order_id] ??= []).push({
    id:sheet.id, day:sheet.expense_day, label:sheet.details.attendanceId ? `Chấm công · ${sheet.details.labor[0]?.name || names.get(sheet.order_id) || "Ca làm"}` : expenseSheetTitle(names.get(sheet.order_id)), amount:sheetTotals(sheet.details).spent,
  });
  for (const expense of periodExpenses) (projectEntries[expense.order_id] ??= []).push({
    id:expense.id, day:expense.expense_day, legacy:true, locked:lockedProjects.has(expense.order_id), label:expense.note || 'Chi phí lịch sử', amount:expenseAmounts(expense).net,
  });
  for (const entries of Object.values(projectEntries)) entries.sort((a,b)=>b.day.localeCompare(a.day));

  const matches = (entry:{order_id:string}) => !activeProject || entry.order_id === activeProject;
  const rows = [
    ...periodSheets.filter(matches).map(sheet=>({kind:'sheet' as const, record:sheet})),
    ...periodExpenses.filter(matches).map(expense=>({kind:'legacy' as const, record:expense})),
  ].sort((a,b)=>b.record.expense_day.localeCompare(a.record.expense_day) || b.record.id.localeCompare(a.record.id));
  const listed = showAll ? rows : rows.slice(0,5);
  const scope = activeProject ? '&project=' + encodeURIComponent(activeProject) : '';
  const allSuffix = showAll ? '&allSheets=1' : '';
  const journalUrl = `/crm?tab=expenses${scope}${selected ? '&sheet=' + selected.id : ''}`;
  const allDates = showAll && !range.active && !range.error && !activeProject;
  const journalToggle = allDates ? '/crm?tab=expenses' : '/crm?tab=expenses&allSheets=1';
  const activeName = names.get(activeProject);
  return <>
    <section className="crm-card" id="phieu-chi">
      {(lockedEdit || !orders.length) && <div className="crm-toolbar"><h2>{selected ? 'Sửa phiếu chi' : 'Lập phiếu chi'}</h2>
        {selected && <Link className="button compact outline" href={`/crm?tab=expenses${dateSuffix}#phieu-chi`}>Lập phiếu mới</Link>}
      </div>}
      {lockedEdit ? <p role="status">{selected?.details.attendanceId ? <>Phiếu tự đồng bộ từ <Link href={`/crm?tab=attendance&edit=${selected.id}`}>Chấm công</Link>.</> : 'Phiếu chi bị khóa trong thời gian thi công.'}</p> : orders.length ? <ExpenseSheetForm key={selected ? selected.id + ':' + selected.revision : 'new:' + (initialProjectId ?? '')} id={selected?.id ?? newId} today={today} walletBalances={walletBalances} orders={projects} materials={materials} employees={employees} sheet={selected} initialProjectId={initialProjectId} onProjectChange={setActiveProject} dateSuffix={dateSuffix} projectTotals={projectTotals} projectEntries={projectEntries} attendanceSheets={attendanceSheets} legacyUnavailable={legacyUnavailable}/>
        : <p>Thêm dự án để lập phiếu chi.</p>}
    </section>
    <section className="crm-card crm-ledger-journal" id="phieu-da-luu">
      <div className="crm-toolbar crm-ledger-heading"><div><h2>Chứng từ chi đã lưu</h2>
        <p>{activeName || 'Tất cả dự án'} · {rows.length} chứng từ</p></div>
        <ExcelLink href={`/crm/export?type=expenses${activeProject ? '&order=' + encodeURIComponent(activeProject) : ''}${dateSuffix}`}/>
      </div>
      <form className="crm-filter crm-time-filter" action="/crm#phieu-da-luu" aria-label="Lọc theo ngày lập phiếu">
        <input type="hidden" name="tab" value="expenses"/>
        {activeProject && <input type="hidden" name="project" value={activeProject}/>}
        {selected && <input type="hidden" name="sheet" value={selected.id}/>}
        {showAll && <input type="hidden" name="allSheets" value="1"/>}
        <DateRangeFields range={range}/>
        <button className="button compact">Lọc thời gian</button>
        {(range.active || range.error) && <Link className="button compact outline" href={`${journalUrl}${allSuffix}#phieu-da-luu`}>Bỏ lọc ngày</Link>}
      </form>
      {range.error ? <p role="alert" className="crm-alert">{range.error}</p> : <p className="crm-filter-note">Lọc theo ngày lập phiếu chi.</p>}
      {legacyUnavailable && <p className="crm-alert" role="status">Chưa tải được chi phí lịch sử. Danh sách hiện chỉ có phiếu chi mới.</p>}
      {rows.length ? <div className="crm-table crm-sheet-journal"><table><thead><tr>{['Ngày','Chứng từ','Tổng chi','Tạm ứng','Tồn quỹ','Thao tác'].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead><tbody>
        {listed.map(entry=>{
          const record = entry.record;
          const synced = entry.kind === 'sheet' && Boolean(entry.record.details.attendanceId);
          const locked = lockedProjects.has(record.order_id) || synced;
          const title = names.get(record.order_id) || record.order_id;
          const totals = entry.kind === 'sheet' ? sheetTotals(entry.record.details) : null;
          const spent = entry.kind === 'legacy' ? expenseAmounts(entry.record).net : totals?.spent ?? 0;
          const editUrl = `/crm?tab=expenses&project=${encodeURIComponent(record.order_id)}&sheet=${record.id}${dateSuffix}${allSuffix}#phieu-chi`;
          return <tr key={entry.kind + ':' + record.id}>
            <td data-label="Ngày">{dateLabel(record.expense_day)}</td>
            <td data-label="Chứng từ"><div className="crm-ledger-item">
              <span data-legacy={entry.kind === 'legacy'}>{synced ? 'Chấm công' : entry.kind === 'sheet' ? 'Phiếu chi' : 'Chi phí lịch sử'}</span>
              {entry.kind === 'sheet' && !locked ? <Link href={editUrl}>{title}</Link> : <strong>{title}</strong>}
              {entry.kind === 'legacy' && entry.record.note && <small>{entry.record.note}</small>}
            </div></td>
            <td data-label="Tổng chi">{currency(spent)}</td>
            <td data-label="Tạm ứng">{totals ? currency(totals.advance) : '—'}</td>
            <td data-label="Tồn quỹ"><strong data-negative={Boolean(totals && totals.balance < 0)}>{totals ? currency(totals.balance) : '—'}</strong></td>
            <td data-label="Thao tác"><div className="crm-expense-actions">
              {entry.kind === 'sheet' && <ExpenseSheetPng sheet={entry.record} project={title}/>}
              {synced ? <Link href={`/crm?tab=attendance&edit=${record.id}`}>Xem ca làm</Link> : locked ? <span>Khóa chỉnh sửa</span> : <>
                {entry.kind === 'sheet' && <Link className="crm-expense-icon" href={editUrl} aria-label="Sửa phiếu chi" title="Sửa phiếu chi"><ActionIcon kind="edit"/></Link>}
                <form action={entry.kind === 'sheet' ? deleteExpenseSheet : deleteExpense}><input name="id" type="hidden" value={record.id}/><DeleteExpenseButton/></form>
              </>}
            </div></td>
          </tr>;
        })}
      </tbody></table></div> : <div className="crm-ledger-empty">
        <strong>{range.active ? 'Không có chứng từ trong khoảng ngày này' : activeName ? 'Dự án này chưa có chứng từ chi' : 'Chưa có chứng từ chi'}</strong>
        <p>{range.active ? 'Bỏ lọc ngày để kiểm tra các khoản đã lưu ở thời điểm khác.' : 'Phiếu chi sẽ xuất hiện ở đây sau khi lưu.'}</p>
      </div>}
      {(sheets.length > 0 || expenses.length > 0) && <div className="crm-toolbar crm-sheet-journal-footer">
        <p>Hiển thị {listed.length}/{rows.length} chứng từ</p>
        {showAll && rows.length > 5 && <Link className="button compact outline" href={`${journalUrl}${dateSuffix}#phieu-da-luu`}>Thu gọn</Link>}
        {rows.length > listed.length && (activeProject || range.active) && <Link className="button compact outline" href={`${journalUrl}${dateSuffix}&allSheets=1#phieu-da-luu`}>Xem hết kết quả đang lọc</Link>}
        {!allDates && <Link className="button compact outline" href={`${journalToggle}#phieu-da-luu`}>Xem tất cả chứng từ</Link>}
      </div>}
    </section>
  </>;
}
