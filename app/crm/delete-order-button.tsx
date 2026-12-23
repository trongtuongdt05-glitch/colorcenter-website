'use client';
import { ActionIcon } from './action-icon';

import { useFormStatus } from 'react-dom';

export function DeleteOrderButton({title}: {title:string}) {
  const {pending} = useFormStatus();
  return <button type="submit" className="crm-danger" disabled={pending} onClick={event=>{
    if (!window.confirm(`Xóa vĩnh viễn dự án “${title}”?`)) event.preventDefault();
  }}><ActionIcon kind="delete"/> {pending ? 'Đang xóa…' : 'Xóa dự án'}</button>;
}
