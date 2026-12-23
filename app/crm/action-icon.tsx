export function ActionIcon({kind}: {kind:'edit'|'delete'|'excel'}) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === 'edit' && <path d="M14 5l5 5M4 20l5-1 11-11a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15l-1 5Z"/>}
    {kind === 'delete' && <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5"/>}
    {kind === 'excel' && <path d="M5 3h10l4 4v14H5zM14 3v5h5M9 12l6 5m0-5-6 5"/>}
  </svg>;
}

export function ExcelLink({href}: {href:string}) {
  return <a className="button compact outline crm-excel-button" href={href}><ActionIcon kind="excel"/> Xuất Excel</a>;
}
