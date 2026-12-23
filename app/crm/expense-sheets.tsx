import Link from 'next/link';
import { DateRangeFields } from './date-range-fields';
import type { crmDateRange } from './date-range';
import { ActionIcon, ExcelLink } from './action-icon';
import { expenseProjectTotals } from './expense-projects';
import { ExpenseSheetPng } from './expense-sheet-png';
import { ExpenseSheetForm } from './expense-sheet-form';
import { deleteExpenseSheet } from './expense-sheet-actions';
import { DeleteExpenseButton } from './delete-expense-button';
import { expenseSheetTitle, sheetTotals, sheetMoney as currency, type ExpenseSheet } from './expense-sheet-model';
import { dateLabel, expenseAmounts, type Expense, type Order } from './model';

export function ExpenseSheets({orders,sheets,expenses,legacyUnavailable,today,selectedId,projectId,range,showAll,lockedProjects}: {orders:Order[];sheets:ExpenseSheet[];expenses:Expense[];legacyUnavailable:boolean;today:string;selectedId?:string;projectId?:string;range:ReturnType<typeof crmDateRange>;showAll:boolean;lockedProjects:ReadonlySet<string>}) {
  const selected = sheets.find(sheet=>sheet.id===selectedId);
  const lockedEdit = selected && lockedProjects.has(selected.order_id);
  const projects = orders.filter(order=>!selected || !lockedProjects.has(order.id)).map(({id,title,order_code})=>({id,title,order_code}));
  const initialProjectId = projects.some(project=>project.id === projectId) ? projectId : undefined;
  const names = new Map(orders.map(order=>[order.id,order.title]));
  const dateSuffix = range.active ? '&' + range.query : '';
  const visibleSheets = sheets.filter(sheet => range.includes(sheet.expense_day))
    .sort((a,b)=>b.expense_day.localeCompare(a.expense_day) || b.id.localeCompare(a.id));
  const listedSheets = showAll ? visibleSheets : visibleSheets.slice(0,5);
  const journalUrl = `/crm?tab=expenses${initialProjectId ? '&project=' + initialProjectId : ''}${selected ? '&sheet=' + selected.id : ''}`;
  const allSuffix = showAll ? '&allSheets=1' : '';
  const allDates = showAll && !range.active && !range.error;
  const journalToggle = allDates ? journalUrl : journalUrl + '&allSheets=1';
  const visibleExpenses = expenses.filter(expense => range.includes(expense.expense_day));
  const projectTotals = Object.fromEntries(expenseProjectTotals(visibleSheets, visibleExpenses));
  const projectEntries: Record<string, {id:string;day:string;label:string;amount:number;legacy?:boolean;locked?:boolean}[]> = {};
  for (const sheet of visibleSheets) (projectEntries[sheet.order_id] ??= []).push({
    id:sheet.id, day:sheet.expense_day, label:expenseSheetTitle(names.get(sheet.order_id)), amount:sheetTotals(sheet.details).spent,
  });
  for (const expense of visibleExpenses) (projectEntries[expense.order_id] ??= []).push({
    id:expense.id, day:expense.expense_day, legacy:true, locked:lockedProjects.has(expense.order_id), label:expense.note || 'Chi phí lịch sử', amount:expenseAmounts(expense).net,
  });
  for (const entries of Object.values(projectEntries)) entries.sort((a,b)=>b.day.localeCompare(a.day));
  return <>
    <section className="crm-card" id="phieu-chi">
      <div className="crm-toolbar"><h2>{selected ? 'Sửa phiếu chi' : 'Lập phiếu chi'}</h2>
        {selected && <Link className="button compact outline" href={`/crm?tab=expenses${dateSuffix}#phieu-chi`}>Lập phiếu mới</Link>}
      </div>
      {lockedEdit ? <p role="status">Phiếu chi bị khóa trong thời gian thi công.</p> : orders.length ? <ExpenseSheetForm key={selected ? selected.id + ':' + selected.revision : 'new:' + (initialProjectId ?? '')} id={selected?.id ?? crypto.randomUUID()} today={today} orders={projects} sheet={selected} initialProjectId={initialProjectId} dateSuffix={dateSuffix} projectTotals={projectTotals} projectEntries={projectEntries} legacyUnavailable={legacyUnavailable}/>
        : <p>Thêm dự án để lập phiếu chi.</p>}
    </section>
    <section className="crm-card" id="phieu-da-luu"><div className="crm-toolbar"><h2>Phiếu chi đã lưu</h2><ExcelLink href={`/crm/export?type=expenses${dateSuffix}`}/></div>
      <form className="crm-filter crm-time-filter" action="/crm#phieu-da-luu" aria-label="Lọc theo ngày lập phiếu">
        <input type="hidden" name="tab" value="expenses"/>
        {initialProjectId && <input type="hidden" name="project" value={initialProjectId}/>}
        {selected && <input type="hidden" name="sheet" value={selected.id}/>}
        {showAll && <input type="hidden" name="allSheets" value="1"/>}
        <DateRangeFields range={range}/>
        <button className="button compact">Lọc thời gian</button>
        {(range.active || range.error) && <Link className="button compact outline" href={`${journalUrl}${allSuffix}#phieu-da-luu`}>Bỏ lọc ngày</Link>}
      </form>
      {range.error ? <p role="alert" className="crm-alert">{range.error}</p> : <p className="crm-filter-note">Lọc theo ngày lập phiếu chi.</p>}
      {visibleSheets.length ? <div className="crm-table crm-sheet-journal"><table><thead><tr>{['Ngày','Phiếu chi','Tổng chi','Tạm ứng','Tồn quỹ','Thao tác'].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead><tbody>
        {listedSheets.map(sheet=>{
          const totals=sheetTotals(sheet.details);
          const editUrl=`/crm?tab=expenses&sheet=${sheet.id}${dateSuffix}${allSuffix}#phieu-chi`;
          const title = expenseSheetTitle(names.get(sheet.order_id));
          return <tr key={sheet.id}>
            <td data-label="Ngày">{dateLabel(sheet.expense_day)}</td><td data-label="Phiếu chi">{lockedProjects.has(sheet.order_id) ? title : <Link href={editUrl}>{title}</Link>}</td>
            <td data-label="Tổng chi">{currency(totals.spent)}</td><td data-label="Tạm ứng">{currency(totals.advance)}</td>
            <td data-label="Tồn quỹ"><strong>{currency(totals.balance)}</strong></td>
            <td data-label="Thao tác"><div className="crm-expense-actions">
              <ExpenseSheetPng sheet={sheet} project={names.get(sheet.order_id) ?? ''}/>
              {lockedProjects.has(sheet.order_id) ? <span>Khóa chỉnh sửa</span> : <><Link className="crm-expense-icon" href={editUrl} aria-label="Sửa phiếu chi" title="Sửa phiếu chi"><ActionIcon kind="edit"/></Link><form action={deleteExpenseSheet}><input name="id" type="hidden" value={sheet.id}/><DeleteExpenseButton/></form></>}
            </div></td>
          </tr>;
        })}
      </tbody></table></div> : <p>{range.active ? 'Không có phiếu chi trong khoảng ngày này.' : 'Chưa có phiếu chi.'}</p>}
      {sheets.length > 0 && <div className="crm-toolbar crm-sheet-journal-footer">
        <p>Hiển thị {listedSheets.length}/{visibleSheets.length} phiếu chi{range.active ? ' trong khoảng đã lọc' : ' của tất cả dự án'}</p>
        <Link className="button compact outline" href={`${journalToggle}#phieu-da-luu`}>
          {allDates ? 'Thu gọn danh sách' : 'Xem tất cả phiếu chi'}
        </Link>
      </div>}
    </section>
  </>;
}
