'use client'
import Link from 'next/link'
import {useState,useEffect,useRef} from 'react'
import {ActionIcon,type ActionIconKind} from './action-icon'
import {crmPath} from './paths'
import './workspace8.css'
const groups:[string,[string,string,ActionIconKind][]][]=[
 ['Điều hành',[['overview','Tổng quan','dashboard'],['orders','Dự án','project'],['calendar','Lịch triển khai','calendar'],['customers','Khách hàng','people']]],
 ['Kế toán',[['expenses','Sổ chi','wallet'],['finance','Tài chính','dashboard'],['audit','Đối soát','excel']]],
 ['Nội bộ',[['attendance','Chấm công','clock'],['payroll','Quyết toán lương','wallet'],['employees','Nhân viên','people'],['materials','Kho vật tư','stock'],['accounts','Tài khoản','settings']]]]
const links:Record<string,string>={finance:'/crm/tai-chinh',payroll:'/crm/luong',audit:'/crm/doi-soat'}
const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replaceAll('đ','d')
export function Workspace8({active,role,name}:{active:string;role:string;name:string}){
 const staff=role==='staff'
 const [mini,setMini]=useState(false),[q,setQ]=useState('')
 const dialog=useRef<HTMLDialogElement>(null)
 const menu:[string,[string,string,ActionIconKind][]][]=staff?[['Cá nhân',[['orders','Công việc','project'],['attendance','Chấm công','clock'],['fund','Sổ quỹ','wallet']]]]:groups
 const visible=menu.map(([label,items])=>({label,items:items.filter(([key])=>key!=='accounts'||role==='senior')}))
 const matches=visible.flatMap(g=>g.items).filter(([,label])=>normalize(label).includes(normalize(q.trim())))
 function open(){setQ('');dialog.current?.showModal();dialog.current?.querySelector('input')?.focus()}
 useEffect(()=>{
  try{setMini(localStorage.getItem('cc-mini')==='1')}catch{}
  function key(e:KeyboardEvent){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){e.preventDefault();open()}}
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)
 },[])
 function item([key,label,icon]:[string,string,ActionIconKind]){
  return <Link prefetch={false} key={key} href={links[key]||crmPath(key)} title={label} aria-label={label} aria-current={active===key?'page':undefined} onClick={()=>dialog.current?.close()}><ActionIcon kind={icon}/><span>{label}</span></Link>
 }
 const logout=<form action="/api/admin-session" method="post"><input type="hidden" name="area" value="crm"/><button name="action" value="logout" aria-label="Đăng xuất" title="Đăng xuất"><ActionIcon kind="logout"/><span>Đăng xuất</span></button></form>
 return <aside className="c8" data-mini={mini}>
 <div className="c8brand"><Link href="/" aria-label="Color Center"><img src="/media/crm-color-c.webp" width="40" height="40" alt=""/><span>Color C<small>WORKSPACE</small></span></Link>
 <button className="c8toggle" aria-label={mini?'Mở rộng':'Thu gọn'} onClick={()=>{setMini(!mini);try{localStorage.setItem('cc-mini',mini?'0':'1')}catch{}}}><ActionIcon kind={mini?'next':'prev'}/></button></div>
 <button className="c8find" onClick={open} aria-label="Tìm chức năng"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><span>Tìm chức năng</span><kbd>Ctrl K</kbd></button>
 <nav aria-label="Điều hướng">{visible.map(g=><section key={g.label}><small>{g.label}</small>{g.items.map(item)}</section>)}</nav>
 <footer><strong>{name}</strong>{logout}</footer>
 <button className="c8mobile" onClick={open} aria-label="Mở menu"><ActionIcon kind="dashboard"/> Menu</button>
 <dialog ref={dialog} aria-label="Menu Color C"><div><input placeholder="Tìm chức năng…" aria-label="Tìm trong menu" value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')dialog.current?.querySelector('a')?.click()}}/><button aria-label="Đóng menu" onClick={()=>dialog.current?.close()}>×</button></div>
 {matches.map(item)}{!matches.length&&<p>Không có mục phù hợp.</p>}{logout}</dialog>
 </aside>
}
