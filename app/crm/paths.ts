export const sections:Record<string,string>={overview:'tong-quan',orders:'du-an',expenses:'so-chi',customers:'khach-hang',employees:'nhan-vien',calendar:'lich-thi-cong',attendance:'cham-cong',materials:'kho',accounts:'tai-khoan',fund:'so-quy'};
export function crmPath(tab:string){return '/crm/'+sections[tab]}
