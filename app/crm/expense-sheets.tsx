import Link from 'next/link';
import { ExpenseSheetPng } from './expense-sheet-png';
import { ExpenseSheetForm } from './expense-sheet-form';
import { deleteExpenseSheet } from './expense-sheet-actions';
import { DeleteExpenseButton } from './delete-expense-button';
import { sheetTotals, sheetMoney as currency, type ExpenseSheet } from './expense-sheet-model';
import { dateLabel, type Order } from './model';

export function ExpenseSheets({orders,sheets,today,selectedId,lockedProjects}: {orders:Order[];sheets:ExpenseSheet[];today:string;selectedId?:string;lockedProjects:ReadonlySet<string>}) {
  const selected = sheets.find(sheet=>sheet.id===selectedId);
  const lockedEdit = selected && lockedProjects.has(selected.order_id);
  const projects = orders.filter(order=>!selected || !lockedProjects.has(order.id)).map(({id,title,order_code})=>({id,title,order_code}));
  const names = new Map(orders.map(order=>[order.id,order.title]));
  return <>
    <section className="crm-card" id="phieu-chi">
      <div className="crm-toolbar"><h2>{selected ? 'Sửa phiếu chi' : 'Lập phiếu chi'}</h2>
        {selected && <Link href="/crm?tab=expenses#phieu-chi">Lập phiếu mới</Link>}
      </div>
      {lockedEdit ? <p role="status">Phiếu chi bị khóa trong thời gian thi công.</p> : orders.length ? <ExpenseSheetForm key={selected ? selected.id + ':' + selected.revision : 'new'} id={selected?.id ?? crypto.randomUUID()} today={today} orders={projects} sheet={selected}/>
        : <p>Thêm dự án để lập phiếu chi.</p>}
    </section>
    <section className="crm-card"><h2>Phiếu chi đã lưu</h2>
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
              {lockedProjects.has(sheet.order_id) ? <span>Khóa chỉnh sửa</span> : <><Link href={editUrl}>Sửa</Link><form action={deleteExpenseSheet}><input name="id" type="hidden" value={sheet.id}/><DeleteExpenseButton/></form></>}
            </div></td>
          </tr>;
        })}
      </tbody></table></div> : <p>Chưa có phiếu chi.</p>}
    </section>
  </>;
}
