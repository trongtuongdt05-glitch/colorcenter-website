'use client';

import { useState } from 'react';
import { dateLabel } from './model';
import { materialAmount, wage, sheetTotals, sheetMoney, type ExpenseSheet } from './expense-sheet-model';

export function ExpenseSheetPng({sheet,project}: {sheet:ExpenseSheet;project:string}) {
  const [error,setError] = useState('');
  async function download() {
    setError('');
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      const width=920, margin=42, lineHeight=24;
      const totals=sheetTotals(sheet.details);
      type Line = {kind:'title'|'meta'|'section'|'row'|'summary'; text:string};
      const lines:Line[]=[
        {kind:'title',text:'PHIẾU CHI · COLOR C'},
        {kind:'meta',text:project || sheet.order_id},
        {kind:'meta',text:'Ngày lập: ' + dateLabel(sheet.expense_day)},
        {kind:'section',text:'VẬT TƯ · VAT ' + sheet.details.vat + '%'},
        ...sheet.details.materials.map(row=>({kind:'row' as const,text:`${row.item} · ${row.quantity} × ${sheetMoney(row.unitPrice)} = ${sheetMoney(materialAmount(row))}${row.note ? ' · ' + row.note : ''}`})),
        {kind:'section',text:'NHÂN CÔNG · TNCN ' + sheet.details.pit + '%'},
        ...sheet.details.labor.map(row=>{
          const pay=wage(row,sheet.details.overtimeFactor);
          return {kind:'row' as const,text:`${row.name} · ${row.days} công: ${sheetMoney(pay.base)} · tăng ca ${row.overtime} công: ${sheetMoney(pay.extra)} · tổng ${sheetMoney(pay.gross)}`};
        }),
        {kind:'section',text:'TẠM ỨNG'},
        ...sheet.details.advances.map(row=>({kind:'row' as const,text:`${dateLabel(row.day)} · ${sheetMoney(row.amount)}${row.note ? ' · ' + row.note : ''}`})),
        {kind:'section',text:'TỔNG HỢP'},
        ...([
          ['Vật tư trước VAT',totals.material],['VAT vật tư',totals.vat],['Nhân công',totals.labor],['TNCN giữ lại',totals.pit],['Lương sau TNCN',totals.labor-totals.pit],
          ['Tổng chi',totals.spent],['Tổng tạm ứng',totals.advance],['Tồn quỹ',totals.balance],
        ] as const).map(([label,value])=>({kind:'summary' as const,text:label + '   ' + sheetMoney(value)})),
      ];
      const fonts={title:'bold 29px sans-serif',meta:'17px sans-serif',section:'bold 18px sans-serif',row:'17px sans-serif',summary:'bold 17px sans-serif'};
      const contents=lines.map(line=>{
        ctx.font=fonts[line.kind];
        const wrapped:string[]=[];
        let current='';
        for (const char of line.text) {
          if (current && ctx.measureText(current+char).width>width-2*margin-24) {
            const cut=current.lastIndexOf(' ');
            if (cut>0) {wrapped.push(current.slice(0,cut));current=current.slice(cut+1);}
            else {wrapped.push(current);current='';}
          }
          current+=char;
        }
        if (current) wrapped.push(current);
        return {...line,wrapped,height:wrapped.length*lineHeight+(line.kind==='section'||line.kind==='title'?22:8)};
      });
      canvas.width=width;
      canvas.height=contents.reduce((sum,line)=>sum+line.height,margin*2);
      ctx.fillStyle='#fffaf5';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.fillStyle='#b84f1b';
      ctx.fillRect(0,0,width,8);
      let y=margin;
      ctx.textBaseline='top';
      for (const line of contents) {
        if (line.kind==='section') {
          ctx.fillStyle='#f2dfcf';
          ctx.fillRect(margin,y-3,width-2*margin,line.height-8);
        }
        ctx.fillStyle=line.kind==='title'||line.kind==='section' ? '#833a1e' : '#2d241e';
        ctx.font=fonts[line.kind];
        line.wrapped.forEach((value,i)=>ctx.fillText(value,margin+(line.kind==='section'?10:0),y+i*lineHeight));
        y+=line.height;
      }
      const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'));
      if (!blob) throw new Error('PNG encoding failed');
      const url=URL.createObjectURL(blob);
      const link=document.createElement('a');
      link.href=url;
      link.download=`phieu-chi-${sheet.expense_day}-${sheet.id.slice(0,8)}.png`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    } catch {
      setError('Chưa tải được PNG. Vui lòng thử lại.');
    }
  }

  return <><button type="button" className="button compact outline" onClick={download}>Tải PNG</button>{error && <span role="alert">{error}</span>}</>;
}
