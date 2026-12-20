'use client';

import { useFormStatus } from 'react-dom';

export function DeleteExpenseButton() {
  const {pending} = useFormStatus();
  return <button type="submit" disabled={pending} className="crm-expense-icon crm-expense-delete"
    aria-label="Xóa khoản chi" title="Xóa khoản chi"
    onClick={event=>{
      if (!window.confirm('Xóa khoản chi này khỏi nhật ký?')) event.preventDefault();
    }}>
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5"/>
    </svg>
  </button>;
}
