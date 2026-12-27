export const sources = ['Giới thiệu', 'Facebook', 'Website', 'Zalo'] as const;
export const stages = ['Đã chốt','Chờ duyệt thiết kế','Đang gia công','Chờ thi công','Đang thi công','Đã bàn giao'] as const;

export type Order = {
  assignee_employee_id?:string|null; material_ids?:string[];
  order_code?:string; designer?:string; crew?:string; acceptance_day?:string|null; warranty_until?:string|null;
  advance?:number; commission_pct?:number;
  id:string; source?:typeof sources[number]|null; lead_id:string|null; title:string; customer:string; phone:string; address:string; assignee:string;
  next_task:string; notes:string; task_due:string|null; survey_day:string|null; install_day:string|null;
  install_end_day:string|null; task_done:boolean;
  handover_day:string|null; payment_due:string|null; closed_day:string; status:typeof stages[number]; amount:number;
};
export type Payment = {id:string;order_id:string;paid_day:string;amount:number;note:string};
export const vietnamDay = (date: number | Date) => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'}).format(date);
const vnd = new Intl.NumberFormat('en-US', {maximumFractionDigits:0});
export const currency = (amount:number) => vnd.format(amount) + ' đ';

export function summarize(orders:Order[], payments:Payment[], start:string, end:string) {
  const inPeriod = (date:string) => date >= start && date <= end;
  const paidByOrder = new Map<string,number>();
  for (const payment of payments) {
    if (payment.paid_day <= end)
      paidByOrder.set(payment.order_id,(paidByOrder.get(payment.order_id) ?? 0) + payment.amount);
  }
  return {
    inPeriod,
    booked: orders.filter(order=>inPeriod(order.closed_day)).reduce((sum,order)=>sum+order.amount,0),
    collected: payments.filter(payment=>inPeriod(payment.paid_day)).reduce((sum,payment)=>sum+payment.amount,0),
    outstanding: orders.filter(order=>order.closed_day<=end).reduce((sum,order)=>sum+Math.max(0,order.amount-(paidByOrder.get(order.id) ?? 0)),0),
    paidByOrder,
  };
}

export function orderUrl(id: string) {
  return `/crm?tab=orders&order=${id}`;
}

export function stageTone(status: Order['status']) {
  return ['blue', 'violet', 'amber', 'slate', 'orange', 'green'][stages.indexOf(status)];
}

export function shiftDay(day: string, count: number) {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

export function dateLabel(day: string) {
  if (/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(day)) return day.slice(0,10).split('-').reverse().join('/');
  return day;
}

export function installationCovers(order: Order, day: string) {
  return Boolean(order.install_day && order.install_day <= day && day <= (order.install_end_day ?? order.install_day));
}

export function parseDisplayDate(value: string) {
  const match = /^(\d{2})\/(\d{2})\/([1-9]\d{3})$/.exec(value);
  if (!match) return null;
  const iso = `${match[3]}-${match[2]}-${match[1]}`;
  const date = new Date(iso + 'T00:00:00Z');
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === iso ? iso : null;
}

export function installDuration(order: Order) {
  if (!order.install_day) return '';
  const end = order.install_end_day ?? order.install_day;
  return String((Date.parse(end) - Date.parse(order.install_day)) / 86_400_000 + 1);
}

export function installationEnd(start: string, days: number) {
  if (!Number.isInteger(days) || days < 1 || days > 3650 || !parseDisplayDate(dateLabel(start))) return null;
  const end = shiftDay(start, days - 1);
  return /^\d{4}-\d{2}-\d{2}$/.test(end) ? end : null;
}

export const customerColumns = ['Tên KH/Công trình', 'SĐT', 'Hạn bảo hành', 'Hạng mục / Ghi chú', 'Nguồn'];

export function customerRows(orders: Order[]) {
  return [...orders].sort((a, b) => b.closed_day.localeCompare(a.closed_day)).map(order => {
    return {
      id: order.id,
      address: order.address,
      cells: [order.title || order.customer, order.phone, order.warranty_until ? dateLabel(order.warranty_until) : '', order.notes, order.source ?? (order.lead_id ? 'Website' : 'Chưa xác định')],
    };
  });
}

export type Expense = {id:string; order_id:string; expense_day:string; unit_price:number; quantity:number; width_m?:number|null; height_m?:number|null; labor:number; tax_pct:number; note:string};

export function parseDimension(value: string) {
  if (!/^\d{1,4}(?:[.,]\d{1,3})?$/.test(value.trim())) return null;
  const metres = Number(value.trim().replace(',', '.'));
  return metres > 0 && metres <= 1000 ? metres : null;
}

export function expenseArea(width: number, height: number) {
  return Math.round(width * 1000) * Math.round(height * 1000) / 1_000_000;
}

export function areaExpenseTotal(unitPrice: number, width: number, height: number) {
  const squareMillimetres = BigInt(Math.round(width * 1000) * Math.round(height * 1000));
  return Number((BigInt(unitPrice) * squareMillimetres + BigInt(500_000)) / BigInt(1_000_000));
}

export function expenseAmounts(expense: Pick<Expense, 'unit_price'|'quantity'|'width_m'|'height_m'|'tax_pct'|'labor'>) {
  const total = expense.width_m != null && expense.height_m != null
    ? areaExpenseTotal(expense.unit_price, expense.width_m, expense.height_m)
    : expense.unit_price * expense.quantity;
  const tax = Number((BigInt(total) * BigInt(Math.round(expense.tax_pct * 100)) + BigInt(5000)) / BigInt(10000));
  return {total, tax, net:total - expense.labor - tax};
}

export function projectAmounts(order: Order, spent: number) {
  const net = order.amount - spent;
  const commission = Math.round(Math.max(0, net) * (order.commission_pct ?? 0) / 100);
  return {net, commission, company:net - commission};
}

export function projection(amount:number,received:number,spent:number, rate:number|null = null) {
  const profit=amount-spent;
  const tax=rate !== null && Number.isFinite(rate) && rate >= 0 && rate <= 100 ? Math.round(Math.max(0,profit)*rate/100) : null;
  return {profit,tax,after:tax === null ? null : profit-tax,cash:received-spent,due:Math.max(0,amount-received)};
}
export function profiles(orders:Order[]) {
  const groups=new Map<string,Order[]>();
  for(const order of [...orders].sort((a,b)=>b.closed_day.localeCompare(a.closed_day))){
    const number=order.phone.replace(/[^0-9]/g,'').replace(/^84(?=\d{9,10}$)/,'0');
    const key=/^0[1-9]\d{8,9}$/.test(number)?number:order.id;
    const list=groups.get(key)??[];
    list.push(order);groups.set(key,list);
  }
  return Array.from(groups,([key,jobs])=>({key,jobs,names:[...new Set(jobs.map(o=>o.customer).filter(Boolean))].join(' / ')||jobs[0].title,total:jobs.reduce((n,o)=>n+o.amount,0)}));
}

// Management estimate: legacy contract values and recorded costs are preserved.
export function projectFinancials(order: Order, received: number, spent: number, rate: number | null) {
  const {net, commission, company} = projectAmounts(order, spent);
  const estimate = projection(order.amount, received, spent + commission, rate);
  return {...estimate, beforeCommission:net, commission, profit:company, cash:received-spent,
    margin:order.amount > 0 ? company / order.amount * 100 : null};
}
