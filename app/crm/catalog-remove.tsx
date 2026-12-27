'use client';

import { useFormStatus } from 'react-dom';

export function CatalogRemove({name}: {name:string}) {
  const {pending} = useFormStatus();
  return <button className="button compact outline crm-catalog-delete" disabled={pending} onClick={event=>{
    if (!window.confirm(`Xóa “${name}” khỏi danh mục đang dùng?`)) event.preventDefault();
  }}>Xóa</button>;
}
