'use client';
import Link from 'next/link';
import {useState} from 'react';
import {ActionIcon, type ActionIconKind} from './action-icon';
export function WorkspaceNav({items,active}:{items:{key:string;label:string;href:string;icon:ActionIconKind}[];active:string}) {
 const [collapsed,setCollapsed]=useState(false);
 return <nav className="cc-workspace-nav" data-collapsed={collapsed} aria-label="Điều hướng Color C Workspace">
 <button type="button" className="cc-nav-toggle" onClick={()=>setCollapsed(v=>!v)} aria-expanded={!collapsed} aria-label={collapsed?'Mở rộng menu':'Thu gọn menu'}>{collapsed?'»':'«'}<span> WORKSPACE</span></button>
 {items.map(item=><Link key={item.key} href={item.href} prefetch={true} title={item.label} aria-label={item.label} aria-current={active===item.key?'page':undefined}><ActionIcon kind={item.icon}/><span>{item.label}</span></Link>)}
 </nav>;
}
