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
      <div className="workspace-actions">{actions}<form action="/api/admin-session" method="post">
        <input type="hidden" name="area" value={area}/>
        <button name="action" value="logout" className="workspace-logout">
          <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M10 4H4v16h6m4-12 4 4-4 4m-5-4h12"/></svg><span>Đăng xuất</span>
        </button>
      </form></div>
    </div>
    {children}
  </header>;
}
