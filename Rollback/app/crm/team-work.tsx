import { TeamBoard } from './team-board';
import { records } from '../../lib/supabase';
import { type Order } from './model';

export type Work = Pick<Order,'id'|'title'|'status'|'assignee'|'install_day'|'install_end_day'|'designer'|'crew'|'notes'>;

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
  return <TeamBoard items={items}/>;
}
