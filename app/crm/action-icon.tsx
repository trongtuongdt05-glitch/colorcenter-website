const paths = {
  edit:'M14 5l5 5M4 20l5-1 11-11a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15l-1 5Z',
  delete:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5',
  excel:'M5 3h10l4 4v14H5zM14 3v5h5M9 12l6 5m0-5-6 5',
  dashboard:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  project:'M3 7h18v13H3zM8 7V4h8v3M3 12h18',
  wallet:'M3 6h16v14H3zM3 6l13-3v3M19 11h2v5h-6v-5z',
  calendar:'M3 6h18v15H3zM7 3v6m10-6v6M3 11h18M7 15h2m3 0h2m3 0h1',
  account:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
  people:'M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM3 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M17 5a3 3 0 0 1 0 6m2 3a4 4 0 0 1 3 4v2',
  clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3 2',
  stock:'M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9M8 5l9 5',
  logout:'M10 4H4v16h6m4-12 4 4-4 4m-5-4h12',
  settings:'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6',
  prev:'m14 6-6 6 6 6',
  next:'m10 6 6 6-6 6',
} as const;

export type ActionIconKind = keyof typeof paths;
export function ActionIcon({kind}: {kind:ActionIconKind}) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]}/></svg>;
}

export function ExcelLink({href}: {href:string}) {
  return <a className="button compact outline crm-excel-button" href={href}><ActionIcon kind="excel"/> Xuất Excel</a>;
}
