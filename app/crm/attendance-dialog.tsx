'use client';

import {useEffect,useRef,type ReactNode} from 'react';
import {useRouter} from 'next/navigation';

export function AttendanceDialog({children,closeHref}: {children:ReactNode;closeHref:string}) {
  const ref=useRef<HTMLDialogElement>(null);
  const router=useRouter();
  useEffect(()=>{if (!ref.current?.open) ref.current?.showModal();},[]);
  return <dialog ref={ref} className="crm-att-dialog" aria-labelledby="attendance-dialog-title"
    onClose={()=>router.replace(closeHref,{scroll:false})}>
    <div className="crm-att-dialog-actions"><button type="button" className="button compact outline" onClick={()=>ref.current?.close()}>Đóng</button></div>
    {children}
  </dialog>;
}
