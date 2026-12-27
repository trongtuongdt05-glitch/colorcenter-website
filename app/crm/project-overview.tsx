'use client';
import { DesignLink } from './design-link';

import { readCrew } from './crew';
import { useState } from 'react';
import { projectFinancials, dateLabel, expenseAmounts, stageTone, type Expense, type Order, type Payment } from './model';
import { expenseSheetDescription, sheetMoney, sheetTotals, type ExpenseSheet } from './expense-sheet-model';
import { expenseProjectTotals } from './expense-projects';
import { downloadReportPng, type ReportLine } from './report-png';

const date = (value?: string | null) => value ? dateLabel(value) : '';
const money = (value: number | null) => value === null ? 'Chưa tải được' : sheetMoney(value);

export function ProjectOverview({order, payments, expenses, sheets, spent, taxRate}: {
  order: Order; payments: Payment[]; expenses: Expense[]; sheets: ExpenseSheet[]; spent: number | null; taxRate: number | null;
}) {
  const [capturing, setCapturing] = useState(false);
  const [feedback, setFeedback] = useState('');
  const received = payments.reduce((total, payment) => total + payment.amount, 0);
  const forecast = spent === null ? null : projectFinancials(order,received,spent,taxRate);
  const profit=forecast?.profit??null;
  const tax = forecast?.tax??null;
  const site = [['Khách hàng', order.customer], ['Số điện thoại', order.phone], ['Địa chỉ', order.address], ['Nguồn', order.source]];
  const team = [['Người phụ trách', order.assignee], ['Thiết kế', order.designer], ['Thợ thi công', readCrew(order.crew).map(row=>row.commission === null ? row.name : `${row.name} (${row.commission}%)`).join(', ')]];
  const milestones = [
    ['Lịch thi công', [...new Set([order.install_day, order.install_end_day])].filter(Boolean).map(date).join(' – ')],
    ['Ngày bàn giao', date(order.handover_day)], ['Hẹn thanh toán', date(order.payment_due)],
    ['Hạn bảo hành', date(order.warranty_until)], ['Ngày chốt đơn', date(order.closed_day)],
    ['Ngày khảo sát', date(order.survey_day)], ['Ngày nghiệm thu', date(order.acceptance_day)],
  ];
  const mainTotals: [string, number | null][] = [
    ['Thực thu', received], ['Chi phí ghi nhận', spent],
    ['Còn phải thu', Math.max(0, order.amount - received)],
    ['Chênh lệch thu và chi phí ghi nhận',forecast?.cash??null],
  ];
  const otherTotals: [string, number | null][] = [
    ['Lãi trước hoa hồng', forecast?.beforeCommission??null], ['Hoa hồng quản lý dự kiến', forecast?.commission??null], ['Lãi dự kiến trước thuế', profit], ['Lãi dự kiến sau thuế',forecast?.after??null], [taxRate === null ? 'Dự phòng thuế (chưa cấu hình)' : `Dự phòng thuế nội bộ (${taxRate}%)`, tax],
    ['Giá trị dự án trước thuế', order.amount],
  ];
  const breakdown = expenseProjectTotals(sheets,expenses).get(order.id);
  const rawCostTotals: [string, number][] = [
    ['Vật tư trước VAT', breakdown?.material??0], ['VAT vật tư ghi nhận', breakdown?.vat??0],
    ['Nhân công gross', breakdown?.labor??0], ['TNCN giữ lại (tham chiếu)', breakdown?.pit??0],
    ['Chi phí lịch sử', breakdown?.legacy??0],
  ];
  const costTotals: [string, number | null][] = rawCostTotals.map(([label,value]) => [label, spent === null ? null : value]);
  type Transaction = {id:string; day:string; note:string; amount:number; detail?:string};
  const incomeRows: Transaction[] = payments.map(({id, paid_day, note, amount}) => ({id, day: paid_day, note: note || 'Khoản thu', amount}));
  const expenseRows: Transaction[] = [
    ...sheets.map(sheet => {
      const totals = sheetTotals(sheet.details);
      return {id: sheet.id, day: sheet.expense_day, note: expenseSheetDescription(sheet,order.title),
        detail: sheet.details.attendanceId ? undefined : `Vật tư và VAT ${sheetMoney(totals.material + totals.vat)} · Nhân công ${sheetMoney(totals.labor)}`,
        amount: totals.spent};
    }),
    ...expenses.map(expense => ({id: expense.id, day: expense.expense_day, note: expense.note || 'Khoản chi', amount: expenseAmounts(expense).net})),
  ].sort((a,b) => b.day.localeCompare(a.day));

  async function capture() {
    setCapturing(true);
    setFeedback('');
    const journalLines = (rows: typeof incomeRows, empty: string): ReportLine[] => rows.length
      ? rows.map(row => ({kind:'row', text:`${date(row.day)} · ${row.note} · ${money(row.amount)}${row.detail ? ' · ' + row.detail : ''}`}))
      : [{kind:'row', text:empty}];
    try {
      await downloadReportPng([
        {kind:'title', text:'TỔNG QUAN DỰ ÁN · COLOR C'},
        {kind:'meta', text:order.title},
        {kind:'section', text:'THÔNG TIN DỰ ÁN'},
        ...[['Mã dự án', order.order_code], ['Tiến độ', order.status], ...site, ...team, ...milestones, ['Hạng mục và ghi chú', order.notes]].map(([label,value]): ReportLine => ({kind:'row', text:`${label} · ${value || 'Chưa cập nhật'}`})),
        {kind:'section', text:'KHOẢN THU'},
        ...journalLines(incomeRows, 'Chưa có khoản thu.'),
        {kind:'section', text:'KHOẢN CHI'},
        ...journalLines(expenseRows, spent === null ? 'Chưa tải được dữ liệu chi.' : 'Chưa có khoản chi.'),
        {kind:'section', text:'TỔNG HỢP'},
        ...[...mainTotals, ...otherTotals, ...costTotals].map(([label,value]): ReportLine => ({kind:'summary', text:`${label} · ${money(value)}`})),
      ], `tong-quan-du-an-${order.id.slice(0,8)}.png`);
      setFeedback('Đã tạo ảnh tổng quan.');
    } catch {
      setFeedback('Chưa tạo được ảnh. Vui lòng thử lại.');
    } finally {
      setCapturing(false);
    }
  }

  function journal(title: string, total: number | null, rows: Transaction[], empty: string) {
    return <section><div className="crm-report-journal-head"><h4>{title}</h4><strong>{money(total)}</strong></div>
      {rows.length ? <ul className="crm-project-journal">
        {rows.map(row => <li key={row.id}><div><strong>{row.note}</strong>
          <small>{date(row.day)}{row.detail && <> · {row.detail}</>}</small></div>
          <b data-negative={row.amount < 0}>{money(row.amount)}</b></li>)}
      </ul> : <p>{empty}</p>}
    </section>;
  }

  function fields(values: (string | null | undefined)[][]) {
    return values.map(([label,value]) => <div key={label}><dt>{label}</dt><dd data-empty={!value}>{label === 'Thiết kế' ? <DesignLink value={value ?? undefined}/> : value || 'Chưa cập nhật'}</dd></div>);
  }

  function metrics(values: [string, number | null][]) {
    return values.map(([label,value]) => <div key={label}><dt>{label}</dt><dd data-wide={money(value).length > 14} data-negative={value !== null && value < 0}>{money(value)}</dd></div>);
  }

  return <section className="crm-card crm-project-overview" aria-labelledby="crm-project-overview-title">
    <header className="crm-report-header">
      <div>
        <h2 id="crm-project-overview-title">Tổng quan dự án</h2>
        <h3 className="crm-report-title">{order.title}</h3><small>Lãi dự kiến dựa trên giá trị chốt và chi phí đã ghi nhận. Chưa có đủ dữ liệu thanh toán để xác định dòng tiền ròng. VAT chưa được xác nhận khấu trừ.</small>
        <div className="crm-report-meta"><span>{order.order_code || 'Mã dự án chưa cập nhật'}</span>
          {order.status && <span className="crm-report-stage" data-tone={stageTone(order.status)}>{order.status}</span>}
        </div>
      </div>
      <button type="button" className="button compact" onClick={capture} disabled={capturing || spent === null}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 6h4l2-3h4l2 3h4a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/></svg>
        {capturing ? 'Đang tạo ảnh…' : 'Chụp nhanh'}
      </button>
    </header>
    <dl className="crm-report-metrics" aria-label="Chỉ số chính">{metrics(mainTotals)}</dl>
    <dl className="crm-report-secondary">{metrics(otherTotals)}</dl>
    <h4>Cơ cấu chi phí ghi nhận</h4><dl className="crm-report-secondary">{metrics(costTotals)}</dl>
    <small>TNCN giữ lại đã nằm trong lương gross, không cộng thêm vào chi phí. Hoa hồng dự kiến tính theo cơ chế hiện tại; cần đối soát nếu đã nhập phiếu chi hoa hồng.</small>
    <details className="crm-extra crm-order-extra">
      <summary>Thông tin và nhật ký thu chi</summary>
    <div className="crm-report-details">
      <section><h4>Thông tin công trình</h4><dl>{fields(site)}</dl></section>
      <section><h4>Nhân sự phụ trách</h4><dl>{fields(team)}</dl></section>
      <section><h4>Lịch và mốc dự án</h4><dl className="crm-report-milestones">{fields(milestones)}</dl></section>
    </div>
    <section className="crm-report-notes"><h4>Hạng mục và ghi chú</h4><p data-empty={!order.notes}>{order.notes || 'Chưa cập nhật'}</p></section>
    <div className="crm-project-journals">
      {journal('Khoản thu', received, incomeRows, 'Chưa có khoản thu.')}
      {journal('Khoản chi', spent, expenseRows, spent === null ? 'Chưa tải được dữ liệu chi.' : 'Chưa có khoản chi.')}
    </div>
    </details>
    {feedback && <p role="status">{feedback}</p>}
  </section>;
}
