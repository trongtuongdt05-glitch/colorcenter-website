import Link from 'next/link';
import type { ReactNode } from 'react';
import './admin-workspace.css';

export function AdminBar({area, children, actions}: {area:'cpanel'|'crm';children?:ReactNode;actions?:ReactNode}) {
  return <header className="workspace-bar">
    <div className="workspace-top">
      <Link className="workspace-brand" href="/" aria-label="Color Center, xem website">
        <img src="/media/crm-color-c.webp" alt="" width={48} height={48}/>
        <strong>Color C <span className="workspace-area">{area === 'crm' ? 'CRM' : 'CPanel'}</span></strong>
      </Link>
      <div style={{display:'flex',alignItems:'center',gap:10}}>{actions}<form action="/api/admin-session" method="post">
        <input type="hidden" name="area" value={area}/>
        <button name="action" value="logout">Đăng xuất</button>
      </form></div>
    </div>
    {children}
  </header>;
}
