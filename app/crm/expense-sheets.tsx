import Link from 'next/link';
import { ActionIcon, ExcelLink } from './action-icon';
import { expenseProjectTotals } from './expense-projects';
import { ExpenseSheetPng } from './expense-sheet-png';
import { ExpenseSheetForm } from './expense-sheet-form';
import { deleteExpenseSheet } from './expense-sheet-actions';
import { DeleteExpenseButton } from './delete-expense-button';
import { sheetTotals, sheetMoney as currency, type ExpenseSheet } from './expense-sheet-model';
import { dateLabel, expenseAmounts, type Expense, type Order } from './model';

export function ExpenseSheets({orders,sheets,expenses,legacyUnavailable,today,selectedId,lockedProjects}: {orders:Order[];sheets:ExpenseSheet[];expenses:Expense[];legacyUnavailable:boolean;today:string;selectedId?:string;lockedProjects:ReadonlySet<string>}) {
  const selected = sheets.find(sheet=>sheet.id===selectedId);
  const lockedEdit = selected && lockedProjects.has(selected.order_id);
  const projects = orders.filter(order=>!selected || !lockedProjects.has(order.id)).map(({id,title,order_code})=>({id,title,order_code}));
  const names = new Map(orders.map(order=>[order.id,order.title]));
  const projectTotals = Object.fromEntries(expenseProjectTotals(sheets, expenses));
  const projectEntries: Record<string, {id:string;day:string;label:string;amount:number}[]> = {};
  for (const sheet of sheets) (projectEntries[sheet.order_id] ??= []).push({
    id:sheet.id, day:sheet.expense_day, label:'Phiếu chi', amount:sheetTotals(sheet.details).spent,
  });
  for (const expense of expenses) (projectEntries[expense.order_id] ??= []).push({
    id:expense.id, day:expense.expense_day, label:expense.note || 'Chi phí lịch sử', amount:expenseAmounts(expense).net,
  });
  for (const entries of Object.values(projectEntries)) entries.sort((a,b)=>b.day.localeCompare(a.day));
  return <>
    <section className="crm-card" id="phieu-chi">
      <div className="crm-toolbar"><h2>{selected ? 'Sửa phiếu chi' : 'Lập phiếu chi'}</h2>
        {selected && <Link className="button compact outline" href="/crm?tab=expenses#phieu-chi">Lập phiếu mới</Link>}
      </div>
      {lockedEdit ? <p role="status">Phiếu chi bị khóa trong thời gian thi công.</p> : orders.length ? <ExpenseSheetForm key={selected ? selected.id + ':' + selected.revision : 'new'} id={selected?.id ?? crypto.randomUUID()} today={today} orders={projects} sheet={selected} projectTotals={projectTotals} projectEntries={projectEntries} legacyUnavailable={legacyUnavailable}/>
        : <p>Thêm dự án để lập phiếu chi.</p>}
    </section>
    <section className="crm-card"><div className="crm-toolbar"><h2>Phiếu chi đã lưu</h2><ExcelLink href="/crm/export?type=expenses"/></div>
      {sheets.length ? <div className="crm-table crm-sheet-journal"><table><thead><tr>{['Ngày','Dự án','Tổng chi','Tạm ứng','Tồn quỹ','Thao tác'].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead><tbody>
        {[...sheets].sort((a,b)=>b.expense_day.localeCompare(a.expense_day)).map(sheet=>{
          const totals=sheetTotals(sheet.details);
          const editUrl=`/crm?tab=expenses&sheet=${sheet.id}#phieu-chi`;
          return <tr key={sheet.id}>
            <td data-label="Ngày">{dateLabel(sheet.expense_day)}</td><td data-label="Dự án">{lockedProjects.has(sheet.order_id) ? names.get(sheet.order_id) : <Link href={editUrl}>{names.get(sheet.order_id)}</Link>}</td>
            <td data-label="Tổng chi">{currency(totals.spent)}</td><td data-label="Tạm ứng">{currency(totals.advance)}</td>
            <td data-label="Tồn quỹ"><strong>{currency(totals.balance)}</strong></td>
            <td data-label="Thao tác"><div className="crm-expense-actions">
              <ExpenseSheetPng sheet={sheet} project={names.get(sheet.order_id) ?? ''}/>
              {lockedProjects.has(sheet.order_id) ? <span>Khóa chỉnh sửa</span> : <><Link className="crm-expense-icon" href={editUrl} aria-label="Sửa phiếu chi" title="Sửa phiếu chi"><ActionIcon kind="edit"/></Link><form action={deleteExpenseSheet}><input name="id" type="hidden" value={sheet.id}/><DeleteExpenseButton/></form></>}
            </div></td>
          </tr>;
        })}
      </tbody></table></div> : <p>Chưa có phiếu chi.</p>}
    </section>
  </>;
}
