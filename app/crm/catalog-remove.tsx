'use client';

import { ActionIcon } from './action-icon';
import { useFormStatus } from 'react-dom';

export function CatalogRemove({name}: {name:string}) {
  const {pending} = useFormStatus();
  return <button className="crm-expense-icon crm-catalog-delete" aria-label={`Xóa ${name}`} title="Xóa khỏi danh mục" disabled={pending} onClick={event=>{
    if (!window.confirm(`Xóa “${name}” khỏi danh mục đang dùng?`)) event.preventDefault();
  }}><ActionIcon kind="delete"/></button>;
}
