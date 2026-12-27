'use client';

import { useState } from 'react';
import { downloadReportPng, type ReportLine } from './report-png';
import { dateLabel } from './model';
import { paymentSourceNames, materialAmount, materialAdvanceTotals, overtimeHours, overtimeEntryAmount, wage, sheetTotals, sheetMoney, type ExpenseSheet } from './expense-sheet-model';

export function ExpenseSheetPng({sheet,project,scope='all'}: {sheet:ExpenseSheet;project:string;scope?:'all'|'materials'|'labor'}) {
  const [error,setError] = useState('');
  async function download() {
    setError('');
    try {
      const d=sheet.details;
      const totals=sheetTotals(d);
      const fund=materialAdvanceTotals(d);
      const summary=(label:string,value:number):ReportLine=>({kind:'summary',text:label + '   ' + sheetMoney(value)});
      const lines:ReportLine[]=[
        {kind:'title',text:scope === 'labor' ? 'PHIẾU CHI NHÂN CÔNG · COLOR C' : scope === 'materials' ? 'PHIẾU CHI VẬT TƯ · COLOR C' : 'PHIẾU CHI · COLOR C'},
        {kind:'meta',text:project || sheet.order_id},
        {kind:'meta',text:'Ngày lập: ' + dateLabel(sheet.expense_day)},
      ];
      if (d.payment) lines.push({kind:'meta',text:'Nguồn chi: ' + paymentSourceNames[d.payment.source] + (d.payment.employeeName ? ' · ' + d.payment.employeeName : '')});
      if (scope !== 'labor') {
        lines.push({kind:'section',text:'VẬT TƯ · VAT ' + d.vat + '%'},
          ...d.materials.map(row=>({kind:'row' as const,text:`${row.item} · ${row.quantity} × ${sheetMoney(row.unitPrice)} = ${sheetMoney(materialAmount(row))}`})),
          summary('Trước VAT',totals.material),summary('VAT',totals.vat),summary('Sau VAT',totals.material+totals.vat));
      }
      if (scope !== 'materials') {
        lines.push({kind:'section',text:'NHÂN CÔNG · TNCN ' + d.pit + '%'},
          ...d.labor.flatMap(row=>{
            const pay=wage(row,d.overtimeFactor);
            return [{kind:'row' as const,text:`${row.name} · ${row.days} công: ${sheetMoney(pay.base)} · tăng ca ${overtimeHours(row)} giờ: ${sheetMoney(pay.extra)} · tổng ${sheetMoney(pay.gross)}`},
              ...(row.overtimeEntries ?? []).map(entry=>({kind:'row' as const,text:`${dateLabel(entry.day)} · ${entry.start && entry.end ? entry.start+'–'+entry.end+' · ' : ''}${entry.hours} giờ · ${sheetMoney(overtimeEntryAmount(entry,row,d.overtimeFactor))}${entry.note ? ' · '+entry.note : ''}`})),
              ...(row.allowances ?? []).map(item=>({kind:'row' as const,text:`Phụ cấp · ${item.description} · ${sheetMoney(item.amount)}`}))];
          }),
          summary('Trước TNCN',totals.labor),summary('TNCN giữ lại',totals.pit),summary('Sau TNCN',totals.labor-totals.pit));
      }
      if (scope !== 'labor') {
        lines.push({kind:'section',text:'TẠM ỨNG'},
          ...d.advances.filter(row=>scope==='all' || row.scope==='material').map(row=>({kind:'row' as const,text:`${dateLabel(row.day)}${row.recipient ? ' · ' + row.recipient : ''} · ${sheetMoney(row.amount)}${row.note ? ' · ' + row.note : ''}`})));
      }
      if (scope === 'materials') lines.push(summary('Tạm ứng vật tư',fund.advance),summary('Tồn quỹ vật tư',fund.balance));
      if (scope === 'all') lines.push(summary('Tổng chi',totals.spent),summary('Tổng tạm ứng',totals.advance),summary('Tồn quỹ',totals.balance));
      await downloadReportPng(lines, `phieu-chi-${scope}-${sheet.expense_day}-${sheet.id.slice(0,8)}.png`);
    } catch {
      setError('Chưa tải được PNG. Vui lòng thử lại.');
    }
  }
  return <><button type="button" className="button compact outline" onClick={download}>Tải PNG</button>{error && <span role="alert">{error}</span>}</>;
}
