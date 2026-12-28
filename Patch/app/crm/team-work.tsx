import {assigned} from './assignments';
import { TeamBoard } from './team-board';
import { records } from '../../lib/supabase';
import { type Order } from './model';

export type Work = Pick<Order,'id'|'title'|'status'|'assignee'|'install_day'|'install_end_day'|'designer'|'crew'|'notes'>;

export async function TeamWork({authId}:{authId:string}) {
  const items: Work[] = [];
  try {
    const [worker]=await records<{id:string}>('crm_employees?auth_user_id=eq.'+authId+'&archived_at=is.null&select=id');
    if(!worker)return <p>Chưa liên kết tài khoản với hồ sơ nhân viên đang hoạt động.</p>;
    const select = 'assignee_employee_id,id,title,status,assignee,install_day,install_end_day,designer,crew,notes';
    for (let offset = 0; ; offset += 200) {
      const batch = await records<Work & {assignee_employee_id?:string}>('crm_orders?select=' + select + '&order=install_day.desc.nullslast,id.asc&limit=200&offset=' + offset);
      for(const order of batch)if(assigned(order,worker.id)){
        const {assignee_employee_id, ...safe}=order;
        items.push({...safe,crew:'',notes:''});
      }
      if (batch.length < 200) break;
    }
  } catch {
    return <p role="alert" className="crm-alert">Không tải được công việc. Kiểm tra kết nối và cấu hình CRM.</p>;
  }
  return <TeamBoard items={items}/>;
}
