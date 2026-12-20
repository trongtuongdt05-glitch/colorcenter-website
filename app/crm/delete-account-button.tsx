'use client';

export function DeleteAccountButton() {
  return <button type="submit" className="crm-danger" onClick={event => {
    if (!window.confirm('Xóa tài khoản này? Người dùng sẽ mất quyền đăng nhập CRM.')) event.preventDefault();
  }}>Xóa tài khoản</button>;
}
