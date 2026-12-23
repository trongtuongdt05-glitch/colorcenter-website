'use client';
import { ActionIcon } from './action-icon';

export function DeleteAccountButton() {
  return <button type="submit" className="crm-danger" onClick={event => {
    if (!window.confirm('Xóa tài khoản này? Người dùng sẽ mất quyền đăng nhập CRM.')) event.preventDefault();
  }}><ActionIcon kind="delete"/> Xóa tài khoản</button>;
}
