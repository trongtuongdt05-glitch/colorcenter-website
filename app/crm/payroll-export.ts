export type PayrollSummary = {id:string;name:string;count:number;minutes:number;extra:number;basePay:number;extraPay:number};
export function payrollCsv(items:PayrollSummary[],month:string):string {
 const quote=(v:string|number)=>{let s=String(v);if(typeof v==='string'&&/^[\s]*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
 const rows:(string|number)[][]=[['Kỳ','Nhân viên','Số ca','Công quy đổi','Phút thường','Phút tăng ca','Tiền công','Tiền tăng ca','Lương theo ca (chưa khấu trừ)'],...items.map(x=>[month,x.name,x.count,Number((x.minutes/480).toFixed(3)),x.minutes,x.extra,x.basePay,x.extraPay,x.basePay+x.extraPay])];
 return '\uFEFF'+rows.map(r=>r.map(quote).join(',')).join('\r\n');
}
