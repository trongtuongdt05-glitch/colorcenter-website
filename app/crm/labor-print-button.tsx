'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { LaborPrint, laborPrintStyles } from './labor-print';

export function LaborPrintButton(props:ComponentProps<typeof LaborPrint>) {
  const printRef = useRef<HTMLDivElement>(null);
  const [printing,setPrinting] = useState(false);
  const [printError,setPrintError] = useState('');
  async function printLabor() {
    if (!printRef.current) return;
    const frame = document.createElement('iframe');
    frame.title = 'In phiếu chi nhân công';
    frame.style.cssText = 'position:fixed;width:1px;height:1px;border:0';
    document.body.append(frame);
    const doc = frame.contentDocument;
    const page = frame.contentWindow;
    if (!doc || !page) { frame.remove(); return; }
    setPrinting(true);
    setPrintError('');
    try {
      const css = doc.createElement('style');
      css.textContent = laborPrintStyles;
      doc.title = 'Phiếu chi nhân công · Color Center';
      doc.documentElement.lang = 'vi';
      doc.head.append(css);
      doc.body.append(doc.importNode(printRef.current,true));
      doc.body.firstElementChild?.removeAttribute('hidden');
      doc.body.querySelector('article')?.removeAttribute('hidden');
      await Promise.all(Array.from(doc.images,image => image.decode()));
      page.addEventListener('afterprint',()=>frame.remove(),{once:true});
      page.focus();
      page.print();
    } catch {
      frame.remove();
      setPrintError('Không tải được bản in. Vui lòng thử lại.');
    } finally {
      setPrinting(false);
    }
  }
  return <>
    <button type="button" className="button compact outline" disabled={printing || (!props.details.labor.length && !props.shifts?.length)} onClick={printLabor}>
      {printing ? 'Đang chuẩn bị…' : 'In phiếu nhân công'}
    </button>
    {printError && <span role="alert">{printError}</span>}
    <div ref={printRef} hidden><LaborPrint {...props}/></div>
  </>;
}
