import Link from 'next/link';
import type { ReactNode } from 'react';
import './admin-workspace.css';

export function AdminBar({area, children, showCpanel = true}: {area:'cpanel'|'crm';children?:ReactNode;showCpanel?:boolean}) {
  return <header className="workspace-bar">
    <div className="workspace-top">
      <Link className="workspace-brand" href="/" aria-label="Color Center, xem website">
        <span aria-hidden="true">C</span><strong>Color Center</strong>
      </Link>
      <nav className="workspace-switch" aria-label="Khu vực quản lý">
        {showCpanel && <Link href="/cpanel" aria-current={area === 'cpanel' ? 'page' : undefined}>CPanel</Link>}
        <Link href="/crm" aria-current={area === 'crm' ? 'page' : undefined}>CRM</Link>
      </nav>
      <form action="/api/admin-session" method="post">
        <input type="hidden" name="area" value={area}/>
        <button name="action" value="logout">Đăng xuất</button>
      </form>
    </div>
    {children}
  </header>;
}
