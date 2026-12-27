import Link from 'next/link';
import { allRows } from './data';
import { DateField, MoneyField } from './fields';
import { saveCashReturn } from './operations-actions';
import { dateLabel, type Order } from './model';
import { sheetMoney } from './expense-sheet-model';
import type { Employee } from './operations-model';

type Entry = {id:string;sheet_id:string|null;order_id:string|null;entry_day:string;amount:number;kind:'advance'|'return'|'spend'|'personal';note:string;fund_code:string};

export async function EmployeeWallet({employee,today,staff}: {employee:Employee;today:string;staff:boolean}) {
  const result = await allRows<Entry>('crm_employee_wallet_entries',{employee_id:'eq.'+employee.id}).catch(()=>null);
  if (!result) return <p className="crm-alert" role="alert">Chưa tải được sổ quỹ nhân viên.</p>;
  const projectIds = [...new Set(result.flatMap(row=>row.order_id ? [row.order_id] : []))];
  const projects = await Promise.all(Array.from({length:Math.ceil(projectIds.length/50)},(_,index)=>
    allRows<Pick<Order,'id'|'title'>>('crm_orders',{id:'in.('+projectIds.slice(index*50,index*50+50).join(',')+')',select:'id,title'}).catch(()=>[])));
  const names = new Map(projects.flat().map(project=>[project.id,project.title]));
  let balance = 0, advances = 0, returned = 0, spent = 0, personal = 0;
  const entries = result.sort((a,b)=>a.entry_day.localeCompare(b.entry_day) || a.kind.localeCompare(b.kind) || a.id.localeCompare(b.id)).map(row=>{
    if (row.kind === 'advance') advances += row.amount;
    else if (row.kind === 'return') returned += row.amount;
    else if (row.kind === 'spend') spent += row.amount;
    else personal += row.amount;
    balance = advances-returned-spent;
    return {...row,balance};
  }).reverse();

  return <div className="crm-stack crm-catalog">
    <section className="crm-card">
      <div className="crm-toolbar"><div><span className="crm-catalog-code">{employee.code}</span><h2>{employee.name}</h2></div>
        {!staff && <Link className="button compact outline" href={`/crm?tab=employees${employee.archived_at ? '&archived=1' : ''}`}>Danh sách nhân viên</Link>}
      </div>
      <dl className="crm-wallet-metrics">
        {[['Đã nhận tạm ứng',advances],['Đã chi từ tạm ứng',spent],['Đã hoàn ứng',returned],['Chi hộ lũy kế (chưa trừ hoàn trả)',personal],['Số dư tạm ứng',balance]].map(([label,amount])=>
          <div key={label}><dt>{label}</dt><dd>{sheetMoney(Number(amount))}</dd></div>)}
      </dl>
    </section>
    {!staff && balance > 0 && <section className="crm-card">
      <h2>Ghi nhận tiền hoàn ứng</h2><p>Số tiền tối đa có thể hoàn: {sheetMoney(balance)}</p>
      <form className="crm-fields" action={saveCashReturn}>
        <input type="hidden" name="id" value={crypto.randomUUID()}/>
        <input type="hidden" name="employee_id" value={employee.id}/>
        <DateField name="entry_day" label="Ngày hoàn ứng" initial={today} required/>
        <MoneyField label="Số tiền (đ)" name="amount"/>
        <label>Ghi chú<input name="note" maxLength={500}/></label>
        <div className="crm-full"><button className="button">Ghi hoàn ứng</button></div>
      </form>
    </section>}
    {balance < 0 && <p className="crm-alert">Số dư tạm ứng âm. Cần đối soát các phiếu chi và hoàn ứng.</p>}
    <section className="crm-card">
      <h2>Lịch sử quỹ</h2>
      {entries.length ? <div className="crm-table"><table>
        <thead><tr><th>Ngày</th><th>Giao dịch</th><th>Dự án</th><th>Số tiền</th><th>Số dư</th></tr></thead>
        <tbody>{entries.map(row=><tr key={row.id}>
          <td data-label="Ngày">{dateLabel(row.entry_day)}</td>
          <td data-label="Giao dịch"><strong>{{advance:'Nhận tạm ứng',return:'Hoàn ứng',spend:'Chi từ tạm ứng',personal:'Nhân viên chi hộ'}[row.kind]}</strong>
            {row.note && <small>{row.note}</small>}
          </td>
          <td data-label="Dự án">{row.order_id ? names.get(row.order_id) ?? 'Dự án' : '—'}
            {!staff && row.sheet_id && <small><Link href={`/crm?tab=expenses&sheet=${row.sheet_id}#phieu-chi`}>Mở phiếu chi</Link></small>}
          </td>
          <td data-label="Số tiền">{row.kind==='advance' ? '+' : row.kind==='personal' ? '' : '−'}{sheetMoney(row.amount)}</td>
          <td data-label="Số dư"><strong>{sheetMoney(row.balance)}</strong></td>
        </tr>)}</tbody>
      </table></div> : <p>Chưa có giao dịch. Các khoản tạm ứng đã lưu và chọn đúng hồ sơ nhân viên sẽ xuất hiện ở đây.</p>}
    </section>
  </div>;
}
