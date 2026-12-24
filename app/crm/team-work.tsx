import { readCrew } from './crew';
import { records } from '../../lib/supabase';
import { QuickProgress } from './progress';
import { dateLabel, type Order } from './model';

type Work = Pick<Order,'id'|'title'|'status'|'assignee'|'install_day'|'install_end_day'|'designer'|'crew'|'notes'>;

export async function TeamWork() {
  const items: Work[] = [];
  try {
    const select = 'id,title,status,assignee,install_day,install_end_day,designer,crew,notes';
    for (let offset = 0; ; offset += 200) {
      const batch = await records<Work>('crm_orders?select=' + select + '&order=install_day.desc.nullslast,id.asc&limit=200&offset=' + offset);
      items.push(...batch);
      if (batch.length < 200) break;
    }
  } catch {
    return <p role="alert" className="crm-alert">Không tải được công việc. Kiểm tra kết nối và cấu hình CRM.</p>;
  }
  return <div className="crm-team-grid">
    {items.length === 0 && <p>Chưa có công việc.</p>}
    {items.map(item=><section key={item.id} className="crm-card crm-job">
      <h2>{item.title}</h2>
      {item.install_day && <p>Thi công {dateLabel(item.install_day)}{item.install_end_day && item.install_end_day !== item.install_day && ' – ' + dateLabel(item.install_end_day)}</p>}
      {item.assignee && <p>Phụ trách {item.assignee}</p>}
      {item.designer && <p>Thiết kế {item.designer}</p>}
      {item.crew && <p>Thi công {readCrew(item.crew).map(row=>row.name).join(', ')}</p>}
      {item.notes && <p className="crm-job-notes">{item.notes}</p>}
      <QuickProgress order={item}/>
    </section>)}
  </div>;
}
