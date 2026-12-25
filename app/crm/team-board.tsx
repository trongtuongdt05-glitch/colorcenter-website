'use client';
import { useState } from 'react';
import type { Work } from './team-work';
import { readCrew } from './crew';
import { DesignLink } from './design-link';
import { QuickProgress } from './progress';
import { dateLabel, stages, stageTone } from './model';

export function TeamBoard({items}: {items: Work[]}) {
  const [query,setQuery] = useState('');
  const [status,setStatus] = useState('');
  const filtered = items.filter(item => (!status || item.status === status) && [item.title,item.assignee,item.crew,item.notes].join(' ').toLocaleLowerCase('vi').includes(query.trim().toLocaleLowerCase('vi')));
  return <div className="crm-team-board">
    <p className="crm-team-intro">Theo dõi lịch thi công, hồ sơ thiết kế và cập nhật tiến độ công trình.</p>
    <div className="crm-team-summary">
      {[['Tất cả công việc',''],['Đang gia công','Đang gia công'],['Đang thi công','Đang thi công'],['Đã bàn giao','Đã bàn giao']].map(([label,value]) => <button type="button" key={label} aria-pressed={status === value} onClick={()=>setStatus(value)}><span>{label}</span><strong>{value ? items.filter(item=>item.status===value).length : items.length}</strong></button>)}
    </div>
    <div className="crm-team-filter"><label>Tìm công việc<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tên công trình, người phụ trách…"/></label><label>Tiến độ<select value={status} onChange={e=>setStatus(e.target.value)}><option value="">Tất cả trạng thái</option>{stages.map(stage=><option key={stage}>{stage}</option>)}</select></label><span role="status">{filtered.length} công việc</span></div>
    <div className="crm-team-grid">
      {!filtered.length && <p className="crm-team-empty">Không có công việc phù hợp.</p>}
      {filtered.map(item=><section key={item.id} className="crm-card crm-job" data-tone={stageTone(item.status)}>
        <header className="crm-job-head"><span className="crm-job-kicker">CÔNG TRÌNH</span><h2>{item.title}</h2><span className="crm-job-badge">{item.status}</span></header>
        <dl className="crm-job-details">
          <div className="crm-job-wide"><dt>Lịch thi công</dt><dd>{item.install_day ? dateLabel(item.install_day) + (item.install_end_day && item.install_end_day !== item.install_day ? ' – ' + dateLabel(item.install_end_day) : '') : 'Chưa lên lịch'}</dd></div>
          <div><dt>Người phụ trách</dt><dd>{item.assignee || 'Chưa phân công'}</dd></div>
          <div><dt>Thiết kế</dt><dd><DesignLink value={item.designer}/></dd></div>
          <div className="crm-job-wide"><dt>Đội thi công</dt><dd>{readCrew(item.crew).map(row=>row.name).join(', ') || 'Chưa phân công'}</dd></div>
        </dl>
        <div className="crm-job-scope"><h3>Hạng mục & ghi chú</h3><p className="crm-job-notes">{item.notes || 'Chưa có ghi chú.'}</p></div>
        <footer className="crm-job-footer"><span>Cập nhật tiến độ</span><QuickProgress order={item}/></footer>
      </section>)}
    </div>
  </div>;
}
