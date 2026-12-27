'use client';

import {useEffect,useRef,type ReactNode} from 'react';

export function AttendanceDialog({children,onDismiss}: {children:ReactNode;onDismiss:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{if (!ref.current?.open) ref.current?.showModal();},[]);
  return <dialog ref={ref} className="crm-att-dialog" aria-labelledby="attendance-dialog-title"
    onClose={onDismiss}>
    <div className="crm-att-dialog-actions"><button type="button" className="button compact outline" onClick={()=>ref.current?.close()}>Đóng</button></div>
    {children}
  </dialog>;
}
