import { addExpense } from './actions';
import { DateField, MoneyField, ExpenseSizeFields } from './fields';
import { currency, dateLabel, expenseArea, expenseAmounts, type Expense, type Order } from './model';

export function Expenses({orders, expenses, today}: {orders:Order[];expenses:Expense[];today:string}) {
  const ordersById = new Map(orders.map(order => [order.id, order]));
  return <div className="crm-stack">
    <section className="crm-card"><h2>Ghi khoản chi</h2>
      {orders.length ? <form className="crm-fields" action={addExpense}>
        <input type="hidden" name="id" value={crypto.randomUUID()}/>
        <label>Đơn hàng<select name="order_id" required defaultValue=""><option value="" disabled>Chọn mã đơn hàng</option>{orders.map(order=>
          <option key={order.id} value={order.id}>{order.order_code ?? 'Đơn hàng'} · {order.title}</option>)}</select></label>
        <DateField name="expense_day" label="Ngày chi" initial={today} required/>
        <ExpenseSizeFields/>
        <MoneyField name="labor" label="Nhân công (₫)" initial={0}/>
        <label>Thuế (%)<input name="tax_pct" type="number" min="0" max="100" step=".01" required defaultValue="0"/></label>
        <label className="crm-full">Ghi chú<input name="note" maxLength={300}/></label>
        <div className="crm-full"><button className="button">Lưu khoản chi</button></div>
      </form> : <p>Thêm đơn hàng để ghi khoản chi theo dự án.</p>}
    </section>
    <section className="crm-card"><h2>Nhật ký chi</h2>
      {expenses.length ? <div className="crm-table"><table><thead><tr>{['Ngày chi','Đơn hàng','Đơn giá','W × H','Diện tích','Tổng tiền','Nhân công','Thuế','Thực chi','Ghi chú'].map(label=><th key={label}>{label}</th>)}</tr></thead><tbody>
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
          </tr>;
        })}
      </tbody></table></div> : <p>Chưa có khoản chi.</p>}
    </section>
  </div>;
}
