'use client';

import { useState } from 'react';
import { downloadReportPng, type ReportLine } from './report-png';
import { dateLabel } from './model';
import { materialAmount, overtimeHours, overtimeEntryAmount, wage, sheetTotals, sheetMoney, type ExpenseSheet } from './expense-sheet-model';

export function ExpenseSheetPng({sheet,project}: {sheet:ExpenseSheet;project:string}) {
  const [error,setError] = useState('');
  async function download() {
    setError('');
    try {
      const totals=sheetTotals(sheet.details);
      const lines:ReportLine[]=[
        {kind:'title',text:'PHIẾU CHI · COLOR C'},
        {kind:'meta',text:project || sheet.order_id},
        {kind:'meta',text:'Ngày lập: ' + dateLabel(sheet.expense_day)},
        {kind:'section',text:'VẬT TƯ · VAT ' + sheet.details.vat + '%'},
        ...sheet.details.materials.map(row=>({kind:'row' as const,text:`${row.item} · ${row.quantity} × ${sheetMoney(row.unitPrice)} = ${sheetMoney(materialAmount(row))}`})),
        {kind:'section',text:'NHÂN CÔNG · TNCN ' + sheet.details.pit + '%'},
        ...sheet.details.labor.flatMap(row=>{
          const pay=wage(row,sheet.details.overtimeFactor);
          return [{kind:'row' as const,text:`${row.name} · ${row.days} công: ${sheetMoney(pay.base)} · tăng ca ${overtimeHours(row)} giờ: ${sheetMoney(pay.extra)} · tổng ${sheetMoney(pay.gross)}`}, ...(row.overtimeEntries ?? []).map(entry=>({kind:'row' as const,text:`  ${dateLabel(entry.day)} · ${entry.hours} giờ · ${sheetMoney(overtimeEntryAmount(entry,row,sheet.details.overtimeFactor))}${entry.note ? ' · ' + entry.note : ''}`}))];
        }),
        {kind:'section',text:'TẠM ỨNG'},
        ...sheet.details.advances.map(row=>({kind:'row' as const,text:`${dateLabel(row.day)}${row.recipient ? ' · ' + row.recipient : ''} · ${sheetMoney(row.amount)}${row.note ? ' · ' + row.note : ''}`})),
        {kind:'section',text:'TỔNG HỢP'},
        ...([
          ['Vật tư trước VAT',totals.material],['VAT vật tư',totals.vat],['Nhân công',totals.labor],['TNCN giữ lại',totals.pit],['Lương sau TNCN',totals.labor-totals.pit],
          ['Tổng chi',totals.spent],['Tổng tạm ứng',totals.advance],['Tồn quỹ',totals.balance],
        ] as const).map(([label,value])=>({kind:'summary' as const,text:label + '   ' + sheetMoney(value)})),
      ];
      await downloadReportPng(lines, `phieu-chi-${sheet.expense_day}-${sheet.id.slice(0,8)}.png`);
    } catch {
      setError('Chưa tải được PNG. Vui lòng thử lại.');
    }
  }

  return <><button type="button" className="button compact outline" onClick={download}>Tải PNG</button>{error && <span role="alert">{error}</span>}</>;
}
