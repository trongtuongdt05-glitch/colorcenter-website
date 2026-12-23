import { records } from '../../lib/supabase';
import { installationCovers, vietnamDay, type Order } from './model';

type ExpenseTable = 'crm_expenses' | 'crm_expense_sheets';

export function expenseLocked(order: Order, today:string) {
  return installationCovers(order, today);
}

export async function expenseAccess(table:ExpenseTable, expenseId:string, destination?:string) {
  const [expense] = await records<{order_id:string}>(`${table}?id=eq.${expenseId}&select=order_id`);
  if (!expense) throw new Error('Expense missing');
  const orderIds = [...new Set([expense.order_id, destination ?? expense.order_id])];
  const orders = await records<Order>(`crm_orders?id=in.(${orderIds.join(',')})&select=id,install_day,install_end_day`);
  if (orders.length !== orderIds.length) throw new Error('Order missing');
  const today = vietnamDay(new Date());
  return {orderId:expense.order_id, locked:orders.some(order=>expenseLocked(order,today))};
}
