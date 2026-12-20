import { crmRoles, crmRoleNames, crmUser, type AuthUser } from '../../lib/crm-auth';
import { supabase } from '../../lib/supabase';
import { saveAccount, removeAccount } from './account-actions';
import { DeleteAccountButton } from './delete-account-button';

export async function Accounts({actorId}: {actorId:string}) {
  const users: AuthUser[] = [];
  try {
    for (let page = 1; ; page++) {
      const response = await supabase('/auth/v1/admin/users?page=' + page + '&per_page=100');
      if (!response.ok) throw new Error('Không tải được tài khoản');
      const {users: batch} = await response.json() as {users: AuthUser[]};
      users.push(...batch);
      if (batch.length < 100) break;
    }
  } catch {
    return <p role="alert" className="crm-alert">Chưa tải được danh sách tài khoản. Kiểm tra cấu hình Supabase Auth.</p>;
  }
  const accounts = users.map(crmUser).filter(user => user !== null);
  return <div className="crm-stack">
    <section className="crm-card"><h2>Thêm tài khoản CRM</h2><form className="crm-fields" action={saveAccount}>
      <AccountFields/>
      <div className="crm-full"><button className="button">Tạo tài khoản</button></div>
    </form></section>
    <section className="crm-card"><h2>Tài khoản hiện có</h2>
      {accounts.map(account => <details className="crm-account" key={account.id}>
        <summary><strong>{account.name}</strong> <span>{account.email} · {crmRoleNames[account.role]}</span></summary>
        {account.owner || account.id === actorId ? <p>Quyền của tài khoản này được bảo vệ.</p> : <>
          <form className="crm-fields" action={saveAccount}>
            <input type="hidden" name="id" value={account.id}/>
            <AccountFields account={account}/>
            <div className="crm-full"><button className="button compact">Lưu tài khoản</button></div>
          </form>
          <form action={removeAccount}><input type="hidden" name="id" value={account.id}/><DeleteAccountButton/></form>
        </>}
      </details>)}
    </section>
  </div>;
}

function AccountFields({account}: {account?: NonNullable<ReturnType<typeof crmUser>>}) {
  return <>
    <label>Họ tên<input name="name" required maxLength={100} defaultValue={account?.name}/></label>
    <label>Email đăng nhập<input name="email" type="email" required maxLength={254} defaultValue={account?.email}/></label>
    <label>Cấp quyền<select name="role" defaultValue={account?.role ?? 'staff'}>{crmRoles.map(role=><option key={role} value={role}>{crmRoleNames[role]}</option>)}</select></label>
    <label>{account ? 'Mật khẩu mới (tùy chọn)' : 'Mật khẩu'}<input name="password" type="password" autoComplete="new-password" required={!account} minLength={12} maxLength={72}/></label>
  </>;
}
