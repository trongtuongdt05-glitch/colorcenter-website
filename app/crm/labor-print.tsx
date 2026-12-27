import { dateLabel, parseDisplayDate } from './model';
import { overtimeEntryAmount, overtimeHourlyRate, overtimeHours, sheetMoney, wage, type Labor, type SheetDetails } from './expense-sheet-model';

export const laborPrintStyles = `
@page{size:A4 portrait;margin:15mm}
*{box-sizing:border-box}
body{margin:0;color:#202938;font:10pt/1.45 Arial,sans-serif}
h1,h2,p,dl,dd{margin:0}
header{display:flex;align-items:center;gap:14px;border-bottom:3px solid #d4743c;padding-bottom:12px;break-inside:avoid}
header img{width:53px;height:53px;object-fit:contain}
.brand{font-size:9pt;font-weight:bold;color:#995024;letter-spacing:.08em}
h1{font-size:22pt;line-height:1.15}
.meta{display:grid;grid-template-columns:2fr 1fr 1fr;gap:12px;background:#f4f5f7;padding:10px;margin:14px 0;break-inside:avoid}
dt{color:#535c69;font-size:9pt} dd{font-weight:bold;overflow-wrap:anywhere}
section{margin-top:16px} h2{font-size:12pt;margin-bottom:6px;break-after:avoid}
table{width:100%;border-collapse:collapse;table-layout:fixed}
th,td{padding:6px 7px;border:1px solid #cbd1db;vertical-align:top;text-align:left;overflow-wrap:anywhere}
th{background:#eef1f6;font-size:8.5pt}
thead{display:table-header-group}
tr{break-inside:avoid}
.num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.ot{margin-top:8px}
.totals{margin:18px 0 0 auto;width:58%;break-inside:avoid;border-top:2px solid #d4743c}
.totals>div{display:flex;justify-content:space-between;gap:10px;padding:7px 9px;border-bottom:1px solid #cbd1db}
.totals .net{background:#eef1f6;font-size:13pt;font-weight:bold;color:#172d49}
.signatures{display:grid;grid-template-columns:repeat(3,1fr);text-align:center;gap:10px;margin-top:23px;min-height:92px;break-inside:avoid}
.signatures small{display:block;color:#535c69}
`;

export function LaborPrint({project,day,code,details,gross,tax,shifts=[]}: {
  project:string;day:string;code:string;details:SheetDetails;gross:number;tax:number;
  shifts?:{row:Labor;factor:number;source:string}[];
}) {
  const rows = [...details.labor.map(row=>({row,factor:details.overtimeFactor,source:''})), ...shifts];
  const total = gross + shifts.reduce((sum,{row,factor})=>sum+wage(row,factor).gross,0);
  return <article hidden>
    <header>
      <img src="/media/crm-color-c.webp" width={53} height={53} alt="Color C"/>
      <div><p className="brand">COLOR CENTER</p><h1>PHIẾU CHI NHÂN CÔNG</h1></div>
    </header>
    <dl className="meta">
      <div><dt>Dự án</dt><dd>{project || '—'}</dd></div>
      <div><dt>Ngày lập phiếu</dt><dd>{day || '—'}</dd></div>
      <div><dt>Mã phiếu</dt><dd>{code}</dd></div>
    </dl>
    {rows.map(({row,factor,source},index)=>{
      const pay = wage(row,factor);
      return <section key={index}>
        <h2>{index + 1}. {row.name || 'Nhân công'}{source && ' · '+source}</h2>
        <table>
          <thead><tr>{['Ngày thi công','Ngày công','Đơn giá công','Tiền công','Tăng ca','Thu nhập'].map(label=><th key={label}>{label}</th>)}</tr></thead>
          <tbody><tr><td>{row.workDay ? dateLabel(parseDisplayDate(row.workDay) ?? row.workDay) : '—'}</td><td className="num">{row.days}</td><td className="num">{sheetMoney(row.dailyRate)}</td><td className="num">{sheetMoney(pay.base)}</td><td className="num">{sheetMoney(pay.extra)}</td><td className="num"><strong>{sheetMoney(pay.gross)}</strong></td></tr></tbody>
        </table>
        {!!row.overtimeEntries?.length && <table className="ot">
          <colgroup><col style={{width:'16%'}}/><col style={{width:'11%'}}/><col style={{width:'18%'}}/><col style={{width:'18%'}}/><col/></colgroup>
          <thead><tr>{['Ngày tăng ca','Số giờ','Đơn giá/giờ','Thành tiền','Ghi chú'].map(label=><th key={label}>{label}</th>)}</tr></thead>
          <tbody>{row.overtimeEntries.map((entry,i)=><tr key={i}><td>{dateLabel(parseDisplayDate(entry.day) ?? entry.day)}</td><td className="num">{entry.hours}</td><td className="num">{sheetMoney(entry.rate ?? overtimeHourlyRate(row,factor))}</td><td className="num">{sheetMoney(overtimeEntryAmount(entry,row,factor))}</td><td>{entry.note || '—'}</td></tr>)}</tbody>
        </table>}
        {!!row.allowances?.length && <p>Phụ cấp: {row.allowances.map(item=>item.description + ' · ' + sheetMoney(item.amount)).join('; ')}</p>}
        {!row.overtimeEntries && row.overtime > 0 && <p>Tăng ca: {overtimeHours(row)} giờ · {sheetMoney(pay.extra)}</p>}
      </section>;
    })}
    <dl className="totals">
      <div><dt>Thu nhập trước TNCN</dt><dd className="num">{sheetMoney(total)}</dd></div>
      <div><dt>TNCN giữ lại</dt><dd className="num">{sheetMoney(tax)}</dd></div>
      <div className="net"><span>Thực nhận</span><strong className="num">{sheetMoney(total-tax)}</strong></div>
    </dl>
    <div className="signatures">{['Người lập phiếu','Người duyệt','Người nhận tiền'].map(role=><div key={role}><strong>{role}</strong><small>Ký, ghi rõ họ tên</small></div>)}</div>
  </article>;
}
