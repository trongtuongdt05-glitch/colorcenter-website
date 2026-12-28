'use client';

import { useFormStatus } from 'react-dom';
import { updateProgress } from './actions';
import { stageTone, stages, type Order } from './model';

type ProgressOrder = Pick<Order, 'id' | 'title' | 'status'>;

function StageSelect({order}: {order: ProgressOrder}) {
  const {pending} = useFormStatus();
  return <select disabled={pending} aria-label={`Tiến độ ${order.title}`} defaultValue={order.status}
    name="status" onChange={event => event.currentTarget.form?.requestSubmit()}>
    {stages.map(stage => <option key={stage}>{stage}</option>)}
  </select>;
}

export function QuickProgress({order, q, status, filters}: {order: ProgressOrder; q?:string; status?:string;filters?:Record<string,string|undefined>}) {
  const hidden = <>
    {Object.entries(filters??{}).map(([k,v])=><input key={k} type="hidden" name={"filter_"+k} value={v??""}/>)}
    <input type="hidden" name="id" value={order.id}/>
    <input type="hidden" name="filter_q" value={q ?? ''}/>
    <input type="hidden" name="filter_status" value={status ?? ''}/>
  </>;
  return <form action={updateProgress} className="crm-stage-select" data-tone={stageTone(order.status)} key={order.status}>
      {hidden}<StageSelect order={order}/>
  </form>;
}
