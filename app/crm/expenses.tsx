import Link from 'next/link';
import { saveExpense, deleteExpense } from './actions';
import { DeleteExpenseButton } from './delete-expense-button';
import { DateField, MoneyField, ExpenseSizeFields } from './fields';
import { currency, dateLabel, expenseArea, expenseAmounts, type Expense, type Order } from './model';

export function Expenses({orders, expenses, today, editId, lockedProjects}: {orders:Order[];expenses:Expense[];today:string;editId?:string;lockedProjects:ReadonlySet<string>}) {
  const ordersById = new Map(orders.map(order => [order.id, order]));
  const editing = expenses.find(expense => expense.id === editId);
  const lockedEdit = editing && lockedProjects.has(editing.order_id);
  const byQuantity = editing && editing.width_m == null;
  return <div className="crm-stack">
    <section className="crm-card" id="khoan-chi">
      <div className="crm-toolbar"><h2>{editing ? 'Sửa khoản chi' : 'Ghi khoản chi'}</h2>
        {editing && <Link href="/crm?tab=expenses">Hủy sửa</Link>}
      </div>
      {lockedEdit ? <p role="status">Khoản chi bị khóa trong thời gian thi công.</p> : orders.length ? <form className="crm-fields" key={editing?.id ?? "new"} action={saveExpense}>
        <input type="hidden" name="id" value={editing?.id ?? crypto.randomUUID()}/>
        {editing && <input type="hidden" name="edit" value="1"/>}
        <label>Đơn hàng<select name="order_id" required defaultValue={editing?.order_id ?? ""}><option value="" disabled>Chọn mã đơn hàng</option>{orders.map(order=>
          <option key={order.id} value={order.id} disabled={Boolean(editing && lockedProjects.has(order.id))}>{order.order_code ?? 'Đơn hàng'} · {order.title}</option>)}</select></label>
        <DateField name="expense_day" label="Ngày chi" initial={editing?.expense_day ?? today} required/>
        {byQuantity ? <>
          <MoneyField name="unit_price" label="Đơn giá (₫)" initial={editing.unit_price}/>
          <label>Số lượng<input name="quantity" type="number" min="1" max="10000" required defaultValue={editing.quantity}/></label>
        </> : <ExpenseSizeFields initialWidth={editing?.width_m} initialHeight={editing?.height_m} initialPrice={editing?.unit_price}/>}
        <MoneyField name="labor" label="Nhân công (₫)" initial={editing?.labor ?? 0}/>
        <label>Thuế (%)<input name="tax_pct" type="number" min="0" max="100" step=".01" required defaultValue={editing?.tax_pct ?? 0}/></label>
        <label className="crm-full">Ghi chú<input name="note" maxLength={300} defaultValue={editing?.note}/></label>
        <div className="crm-full"><button className="button">{editing ? 'Lưu thay đổi' : 'Lưu khoản chi'}</button></div>
      </form> : <p>Thêm đơn hàng để ghi khoản chi theo dự án.</p>}
    </section>
    <section className="crm-card"><h2>Nhật ký chi</h2>
      {expenses.length ? <div className="crm-table"><table><thead><tr>{['Ngày chi','Đơn hàng','Đơn giá','W × H','Diện tích','Tổng tiền','Nhân công','Thuế','Thực chi','Ghi chú','Thao tác'].map(label=><th key={label}>{label}</th>)}</tr></thead><tbody>
        {[...expenses].sort((a,b)=>b.expense_day.localeCompare(a.expense_day)).map(expense=>{
          const order = ordersById.get(expense.order_id);
          const {total,tax,net} = expenseAmounts(expense);
          const w = expense.width_m;
          const h = expense.height_m;
          const format = new Intl.NumberFormat('vi-VN', {maximumFractionDigits:6});
          return <tr key={expense.id}>
            <td data-label="Ngày chi">{dateLabel(expense.expense_day)}</td><td data-label="Đơn hàng">{order?.title}<small>{order?.order_code}</small></td>
            <td data-label="Đơn giá">{currency(expense.unit_price)}{w != null && h != null ? '/m²' : ' × ' + expense.quantity}</td>
            <td data-label="W × H">{w != null && h != null ? format.format(w) + ' × ' + format.format(h) + ' m' : '—'}</td>
            <td data-label="Diện tích">{w != null && h != null ? format.format(expenseArea(w,h)) + ' m²' : '—'}</td>
            <td data-label="Tổng tiền">{currency(total)}</td><td data-label="Nhân công">{currency(expense.labor)}</td>
            <td data-label="Thuế">{currency(tax)} ({expense.tax_pct}%)</td><td data-label="Thực chi"><strong>{currency(net)}</strong></td>
            <td data-label="Ghi chú">{expense.note || '—'}</td>
            <td data-label="Thao tác">{lockedProjects.has(expense.order_id) ? <span>Khóa chỉnh sửa</span> : <div className="crm-expense-actions">
              <Link className="crm-expense-icon" href={`/crm?tab=expenses&expense=${expense.id}#khoan-chi`} aria-label="Sửa khoản chi" title="Sửa khoản chi">
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="m4 16 12-12 4 4L8 20H4zM14 6l4 4"/></svg>
              </Link>
              <form action={deleteExpense}><input type="hidden" name="id" value={expense.id}/><DeleteExpenseButton/></form>
            </div>}</td>
          </tr>;
        })}
      </tbody></table></div> : <p>Chưa có khoản chi.</p>}
    </section>
  </div>;
}
