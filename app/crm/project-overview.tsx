'use client';

import { useState } from 'react';
import { dateLabel, expenseAmounts, type Expense, type Order, type Payment } from './model';
import { sheetMoney, sheetTotals, type ExpenseSheet } from './expense-sheet-model';
import { downloadReportPng, type ReportLine } from './report-png';

const date = (value?: string | null) => value ? dateLabel(value) : '—';
const money = (value: number | null) => value === null ? 'Chưa tải được' : sheetMoney(value);

export function ProjectOverview({order, payments, expenses, sheets, spent}: {
  order: Order; payments: Payment[]; expenses: Expense[]; sheets: ExpenseSheet[]; spent: number | null;
}) {
  const [capturing, setCapturing] = useState(false);
  const [feedback, setFeedback] = useState('');
  const received = payments.reduce((total, payment) => total + payment.amount, 0);
  const profit = spent === null ? null : received - spent;
  const tax = profit === null ? null : Math.round(Math.max(0, profit) * 27 / 100);
  const information = [
    ['Mã dự án', order.order_code], ['Khách hàng', order.customer], ['SĐT', order.phone],
    ['Địa chỉ', order.address], ['Tiến độ', order.status], ['Nguồn', order.source],
    ['Người phụ trách', order.assignee], ['Thiết kế', order.designer], ['Thợ thi công', order.crew],
    ['Ngày chốt đơn', date(order.closed_day)], ['Ngày khảo sát', date(order.survey_day)],
    ['Lịch thi công', [order.install_day, order.install_end_day].filter((day, index, days) => day && days.indexOf(day) === index).map(date).join(' – ')],
    ['Ngày bàn giao', date(order.handover_day)], ['Ngày nghiệm thu', date(order.acceptance_day)],
    ['Hẹn thanh toán', date(order.payment_due)], ['Hạn bảo hành', date(order.warranty_until)],
    ['Hạng mục và ghi chú', order.notes],
  ];
  const totals: [string, number | null][] = [
    ['Tổng tiền dự án (trước thuế)', order.amount], ['Thực thu', received],
    ['Còn phải thu', Math.max(0, order.amount - received)], ['Tổng chi', spent],
    ['Lợi nhuận trước thuế', profit], ['Thuế TNDN dự tính (27%)', tax],
    ['Lợi nhuận sau thuế', profit !== null && tax !== null ? profit - tax : null],
  ];
  const incomeRows = payments.map(({id, paid_day, note, amount}) => ({id, day: paid_day, note: note || 'Khoản thu', amount}));
  const expenseRows = [
    ...sheets.map(sheet => {
      const totals = sheetTotals(sheet.details);
      return {id: sheet.id, day: sheet.expense_day, note: `Phiếu chi · Vật tư và VAT ${sheetMoney(totals.material + totals.vat)} · Nhân công ${sheetMoney(totals.labor)}`, amount: totals.spent};
    }),
    ...expenses.map(expense => ({id: expense.id, day: expense.expense_day, note: expense.note || 'Khoản chi', amount: expenseAmounts(expense).net})),
  ].sort((a,b) => b.day.localeCompare(a.day));

  async function capture() {
    setCapturing(true);
    setFeedback('');
    const journalLines = (rows: typeof incomeRows, empty: string): ReportLine[] => rows.length
      ? rows.map(row => ({kind:'row', text:`${date(row.day)} · ${row.note} · ${money(row.amount)}`}))
      : [{kind:'row', text:empty}];
    try {
      await downloadReportPng([
        {kind:'title', text:'TỔNG QUAN DỰ ÁN · COLOR C'},
        {kind:'meta', text:order.title},
        {kind:'section', text:'THÔNG TIN DỰ ÁN'},
        ...information.map(([label,value]): ReportLine => ({kind:'row', text:`${label} · ${value || '—'}`})),
        {kind:'section', text:'KHOẢN THU'},
        ...journalLines(incomeRows, 'Chưa có khoản thu.'),
        {kind:'section', text:'KHOẢN CHI'},
        ...journalLines(expenseRows, spent === null ? 'Chưa tải được dữ liệu chi.' : 'Chưa có khoản chi.'),
        {kind:'section', text:'TỔNG HỢP'},
        ...totals.map(([label,value]): ReportLine => ({kind:'summary', text:`${label} · ${money(value)}`})),
      ], `tong-quan-du-an-${order.id.slice(0,8)}.png`);
      setFeedback('Đã tạo ảnh tổng quan.');
    } catch {
      setFeedback('Chưa tạo được ảnh. Vui lòng thử lại.');
    } finally {
      setCapturing(false);
    }
  }

  function journal(title: string, rows: typeof incomeRows, empty: string) {
    return <div><h3>{title}</h3>{rows.length ? <ul className="crm-project-journal">
      {rows.map(row => <li key={row.id}><div><strong>{row.note}</strong><small>{date(row.day)}</small></div><b>{money(row.amount)}</b></li>)}
    </ul> : <p>{empty}</p>}</div>;
  }

  return <section className="crm-card crm-project-finance crm-project-overview">
    <div className="crm-toolbar"><h2>Tổng quan dự án</h2>
      <button type="button" className="button compact" onClick={capture} disabled={capturing || spent === null}>{capturing ? 'Đang tạo ảnh…' : 'Chụp nhanh'}</button>
    </div>
    <h3>{order.title}</h3>
    <dl className="crm-project-info">{information.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}</dl>
    <div className="crm-project-journals">
      {journal('Khoản thu', incomeRows, 'Chưa có khoản thu.')}
      {journal('Khoản chi', expenseRows, spent === null ? 'Chưa tải được dữ liệu chi.' : 'Chưa có khoản chi.')}
    </div>
    <h3>Tổng hợp thu chi</h3>
    <dl>{totals.map(([label,value]) => <div key={label}><dt>{label}</dt><dd data-negative={value !== null && value < 0}>{money(value)}</dd></div>)}</dl>
    <p>Thuế TNDN dự tính bằng 27% lợi nhuận dương từ thực thu trừ tổng chi.</p>
    {feedback && <p role="status">{feedback}</p>}
  </section>;
}
