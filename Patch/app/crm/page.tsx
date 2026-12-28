import {assignedTitles} from './assignments';
import { planningTaxRate } from './workspace-tax';
import { WorkspaceNav } from './workspace-nav';
import {crmPath} from './paths';
import { ActionIcon, type ActionIconKind } from './action-icon';
import { EmployeeWallet } from './employee-wallet';
import { AttendanceList, EmployeeList, MaterialList } from './operations';
import type { Employee, StockMaterial } from './operations-model';
import type { Metadata } from 'next';
import Link from 'next/link';
import { AdminBar } from '../_components/admin-bar';
import { crmRoleNames, currentCrmUser } from '../../lib/crm-auth';
import { Accounts } from './accounts';
import { expenseLocked } from './expense-lock';
import { crmDateRange } from './date-range';
import { DateRangeFields } from './date-range-fields';
import { ExcelLink } from './action-icon';
import { ExpenseSheets } from './expense-sheets';
import type { ExpenseSheet } from './expense-sheet-model';
import { expenseProjectTotals } from './expense-projects';
import { TeamWork } from './team-work';
import { allRows } from './data';
import { currency, dateLabel, installDuration, orderUrl, stages, summarize, vietnamDay, projectAmounts, type Order, type Payment, type Expense } from './model';
import { OrderForm } from './order-form';
import { deleteOrder } from './actions';
import { DeleteOrderButton } from './delete-order-button';
import { MonthCalendar } from './calendar';
import { QuickProgress } from './progress';
import { CustomerTable } from './customers';
import { ProjectOverview } from './project-overview';
import { WorkDashboard } from './work-dashboard';
import './crm.css';
import './phase.css';
import './workspace-refresh.css';
import {FinancialPanel,StaffSummary,StockSummary} from './panels';

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: 'CRM | Color Center', robots: { index: false, follow: false } };
const tabs = { overview: 'Tổng quan', orders: 'Dự án', expenses: 'Sổ chi', calendar: 'Lịch triển khai', customers: 'Khách hàng', employees:'Nhân viên', attendance:'Chấm công', materials:'Kho vật tư' };
const navIcons:Record<string,ActionIconKind> = {overview:'dashboard',orders:'project',expenses:'wallet',calendar:'calendar',customers:'people',attendance:'clock',employees:'account',materials:'stock',fund:'wallet'};
export default async function Crm({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await currentCrmUser();
  const query = await searchParams;
  if (!user) return <main className="workspace-shell crm-signin">
    <section className="crm-card">
      <span className="crm-eyebrow">COLOR C · CRM</span><h1>Đăng nhập</h1>
      {query.loi && <p role="alert" className="crm-alert">{query.loi === 'cau-hinh' ? 'CRM chưa được cấu hình.' : 'Không đăng nhập được. Kiểm tra email và mật khẩu.'}</p>}
      <form action="/api/admin-session" method="post" className="crm-stack">
        <input type="hidden" name="area" value="crm"/>
        <label>Email <input name="email" type="email" autoComplete="username" required/></label>
        <label>Mật khẩu <input name="password" type="password" autoComplete="current-password" required/></label>
        <button className="button">Đăng nhập CRM</button>
      </form>
    </section>
  </main>;
  const staff = user.role === 'staff';
  const availableTabs = staff ? {orders:'Công việc', attendance:'Chấm công', fund:'Sổ quỹ'} : user.role === 'senior' ? {...tabs, accounts:'Tài khoản'} : tabs;
  const activeTab = query.tab === 'fund' ? 'fund' : Object.keys(availableTabs).find(key => key === query.tab) ?? (staff ? 'orders' : 'overview');
  const error = query.error==='pay-locked'?'Kỳ lương đã khóa. Liên hệ Admin trước khi thay đổi ca.':query.error==='stock-stale'?'Tồn kho đã thay đổi. Mở lại vật tư để kiểm tra trước khi lưu.':query.error==='overlap'?'Ca này chồng giờ với ca đã ghi của nhân viên. Kiểm tra cả ca qua đêm.':query.error === 'attendance-hours' ? 'Giờ bắt đầu và giờ kết thúc phải khác nhau.'
    : query.error === 'attendance-own' ? 'Nhân viên chỉ được ghi ca mới cho mình.'
    : query.error === 'attendance-link' ? 'Chưa liên kết được hồ sơ. Kiểm tra hồ sơ đã có tài khoản khác hay chưa.'
    : query.error === 'attendance-save' ? 'Chưa lưu được ca làm. Kiểm tra ca có bị trùng và cơ sở dữ liệu đã cập nhật.'
    : query.error === 'expense-locked' ? 'Quản lý không thể sửa hoặc xóa khoản chi trong thời gian thi công dự án.'
    : query.error === 'sheet-input' ? 'Kiểm tra dự án, ngày và dữ liệu các dòng trước khi lưu phiếu.'
    : query.error === 'sheet-stale' ? 'Phiếu vừa được thay đổi ở phiên khác. Kiểm tra lại dữ liệu mới trước khi lưu.'
    : query.error === 'order-linked' ? 'Dự án có khoản thu hoặc khoản chi liên kết nên chưa thể xóa.'
    : query.error === 'order-delete' ? 'Chưa xóa được dự án. Kiểm tra quyền xóa trong Supabase và thử lại.'
    : query.error === 'order-schema' ? 'Supabase chưa có đủ cột của CRM V2. Kiểm tra các tệp SQL cập nhật CRM.'
    : query.error === 'order-permission' ? 'CRM chưa có quyền lưu đơn trong Supabase. Kiểm tra cấu hình khóa máy chủ và quyền bảng crm_orders.'
    : query.error === 'wallet-balance' ? 'Số tiền hoàn ứng vượt quá số dư tạm ứng hiện có.' : query.error === 'dates' ? 'Nhập ngày bắt đầu và số ngày thi công hợp lệ.' : query.error === 'input' ? 'Vui lòng kiểm tra các trường và thử lại.' : 'Chưa lưu được. Vui lòng thử lại.';
  const alerts = <>{query.error && <p role="alert" className="crm-alert">{error}</p>}{(query.saved === '1' || query.deleted === '1') && <p role="status" className="crm-status">{query.deleted === '1' ? 'Đã xóa dự án.' : 'Đã lưu thay đổi.'}</p>}</>;
  const header = <AdminBar area="crm" actions={user.role === 'senior' && <Link className="button compact outline" href="/crm/tai-khoan"><ActionIcon kind="account"/> Tài khoản</Link>}>
    <WorkspaceNav items={[...Object.entries(availableTabs).map(([key,label])=>({key,label,href:crmPath(key),icon:navIcons[key] ?? 'account'})),...staff?[]:[{key:'audit',label:'Đối soát',href:'/crm/doi-soat',icon:'dashboard' as const},{key:'finance',label:'Tài chính',href:'/crm/tai-chinh',icon:'wallet' as const},{key:'payroll',label:'Quyết toán lương',href:'/crm/luong',icon:'people' as const}]]} active={activeTab}/>
  </AdminBar>;
  const identity = <div className="crm-identity"><span className="crm-eyebrow">CRM COLOR C</span><span>{user.name} · {crmRoleNames[user.role]}</span></div>;
  if (activeTab === 'fund') {
    const employeeId = staff ? user.id : query.employee;
    const valid = employeeId && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(employeeId);
    const [employee] = valid ? await allRows<Employee>('crm_employees',
      staff ? {auth_user_id:'eq.'+employeeId} : {id:'eq.'+employeeId}).catch(()=>[]) : [];
    return <main className="workspace-shell crm-v2" data-crm-view={activeTab}>{header}<div className="crm workspace-content">
      {identity}<h1>Sổ quỹ nhân viên</h1>{alerts}
      {employee ? <EmployeeWallet employee={employee} today={vietnamDay(new Date())} staff={staff}/>
        : <p className="crm-alert">Chưa tìm thấy hồ sơ nhân viên. Kiểm tra liên kết tài khoản hoặc chọn lại nhân viên.</p>}
    </div></main>;
  }
  if ((staff && activeTab !== 'attendance') || activeTab === 'accounts') return <main className="workspace-shell crm-v2" data-crm-view={activeTab}>{header}
    <div className="crm workspace-content">{identity}<h1>{staff ? 'Công việc triển khai' : 'Quản lý tài khoản'}</h1>
    {alerts}{staff ? <TeamWork authId={user.id}/> : <Accounts actorId={user.id}/>}</div>
  </main>;
  const tab = activeTab as keyof typeof tabs;
  const today = vietnamDay(new Date());
  const wantEmployees = tab === 'orders' || tab === 'employees' || tab === 'attendance' || tab === 'expenses';
  const wantMaterials = tab === 'orders' || tab === 'expenses' || tab === 'materials';
  const ordersTask=tab==='attendance'?(staff?assignedTitles(user.id):allRows<Pick<Order,'id'|'title'>>('crm_orders',{select:'id,title'})).catch(()=>null):Promise.resolve([]);
  const [employees,materials,walletRows] = await Promise.all([
    wantEmployees ? allRows<Employee>('crm_employees',staff ? {auth_user_id:'eq.' + user.id,select:'id,code,name',archived_at:'is.null'} : {}).catch(()=>null) : [],
    wantMaterials ? allRows<StockMaterial>('crm_materials').catch(()=>null) : [],
    tab === 'expenses' ? allRows<{id:string;balance:number}>('crm_employee_wallet_balances').catch(()=>null) : [],
  ]);
  if (tab === 'employees' || tab === 'attendance' || tab === 'materials') {
    const operationOrders = await ordersTask;
    const unavailable = (tab === 'materials' && !materials) || (tab !== 'materials' && !employees) || !operationOrders;
    return <main className="workspace-shell crm-v2" data-crm-view={activeTab}>{header}<div className="crm workspace-content">
      {identity}{tab!=='attendance'&&<h1>{tabs[tab]}</h1>}{alerts}
      {tab==='employees' && employees && !query.edit && !query.archived && <StaffSummary people={employees.filter(e=>!e.archived_at)} today={today}/>}
      {tab==='materials' && materials && !query.archived && <StockSummary items={materials.filter(i=>!i.archived_at)}/>}
      {unavailable ? <p className="crm-alert">Chưa tải được danh mục. Kiểm tra cấu hình cơ sở dữ liệu CRM.</p>
        : tab === 'employees' ? <EmployeeList employees={(employees ?? []).filter(item=>Boolean(item.archived_at)===(query.archived==='1'))} editing={query.edit} archived={query.archived==='1'}/>
        : tab === 'materials' ? <MaterialList materials={(materials ?? []).filter(item=>Boolean(item.archived_at)===(query.archived==='1'))} editing={query.edit} archived={query.archived==='1'}/>
        : <AttendanceList employees={employees ?? []} orders={operationOrders} today={today} editing={query.edit} day={query.day} period={query.period} from={query.from} to={query.to} staff={staff} open={query.open === '1' || Boolean(query.error && query.day)}/>}
    </div></main>;
  }
  const range = query.range === 'day' || query.range === 'week' || query.range === 'year' ? query.range : 'month';
  const day = Date.parse(today + 'T00:00:00Z');
  const monday = day - ((new Date(day).getUTCDay() + 6) % 7) * 86400000;
  const start = range === 'day' ? today : range === 'week' ? vietnamDay(monday) : range === 'year' ? today.slice(0, 4) + '-01-01' : today.slice(0, 7) + '-01';
  const nextMonthEnd = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)), 0));
  const end = range === 'day' ? today : range === 'week' ? vietnamDay(monday + 6 * 86400000) : range === 'year' ? today.slice(0, 4) + '-12-31' : vietnamDay(nextMonthEnd);
  const requestedOrder = typeof query.order === 'string' &&
    /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(query.order) ? query.order : null;
  let orders: Order[], payments: Payment[], expenses: Expense[], sheets: ExpenseSheet[];
  let orderExpensesUnavailable = false;
  let legacyExpensesUnavailable = false;
  try {
    [orders, payments, expenses, sheets] = await Promise.all([
      allRows<Order>('crm_orders'),
      tab === 'orders' ? allRows<Payment>('crm_payments')
        : tab === 'overview' ? allRows<Payment>('crm_payments', {paid_day:'lte.' + end}) : [],
      tab === 'overview' ? allRows<Expense>('crm_expenses', {expense_day:'lte.'+end}).catch(() => {
        legacyExpensesUnavailable = true;
        return [];
      })
        : tab === 'orders' || tab === 'expenses' ? allRows<Expense>('crm_expenses').catch(() => {
          legacyExpensesUnavailable = true;
          return [];
        }) : [],
      tab === 'expenses' || tab === 'orders' ? allRows<ExpenseSheet>('crm_expense_sheets').catch(() => {
        orderExpensesUnavailable = true;
        return [];
      }) : tab === 'overview' ? allRows<ExpenseSheet>('crm_expense_sheets', {expense_day:'lte.'+end}).catch(() => {
        orderExpensesUnavailable = true;
        return [];
      }) : [],
    ]);
  } catch {
    return <main className="workspace-shell crm-v2" data-crm-view={activeTab}>{header}<div className="crm workspace-content"><p role="alert" className="crm-alert">Không tải được dữ liệu CRM. Kiểm tra kết nối Supabase và cấu hình bảng CRM.</p></div></main>;
  }
  if (tab === 'orders' && legacyExpensesUnavailable) orderExpensesUnavailable = true;
  const projectExpenses = expenseProjectTotals(sheets,expenses);
  const spent = new Map(Array.from(projectExpenses,([id,total])=>[id,total.spent]));
  const spending = tab==='overview' ? Array.from(expenseProjectTotals(sheets.filter(s=>s.expense_day>=start),expenses.filter(e=>e.expense_day>=start)).values()).reduce((sum,t)=>sum+t.spent,0):0;
  const summary = summarize(orders, payments, start, tab === 'orders' ? '9999-12-31' : end);
  const balances = summary.paidByOrder;
  const selected = tab === 'orders' ? orders.find(order => order.id === requestedOrder) : undefined;
  const selectedPayments = selected ? payments.filter(payment => payment.order_id === selected.id).sort((a, b) => b.paid_day.localeCompare(a.paid_day)) : [];
  const dateFilter = crmDateRange(query.from, query.to);
  const projectList = new URLSearchParams({tab:'orders'});
  if (query.q) projectList.set('q', query.q);
  if (query.status) projectList.set('status', query.status);
  const projectListUrl = '/crm?' + projectList;
  const dateSuffix = dateFilter.active ? '&' + dateFilter.query : '';
  const projectExport = new URLSearchParams({type:'projects'});
  if (selected) projectExport.set('order', selected.id);
  else {
    if (query.q) projectExport.set('q', query.q);
    if (query.status) projectExport.set('status', query.status);
  }
  if (!selected && dateFilter.active) for (const [key,value] of new URLSearchParams(dateFilter.query)) projectExport.set(key,value);
  const periodOrders = tab === 'overview' ? orders.filter(order=>summary.inPeriod(order.closed_day)) : [];
  const term = typeof query.q === 'string' ? query.q.trim().toLocaleLowerCase('vi') : '';
  const filtered = orders.filter(order => dateFilter.includes(order.closed_day) && (!query.status || order.status === query.status) &&
    (!term || [order.customer, order.title, order.phone, order.order_code ?? ''].some(value => value.toLocaleLowerCase('vi').includes(term))))
    .sort((a, b) => b.closed_day.localeCompare(a.closed_day));
  const projectRows = tab === 'orders' ? filtered.map(order => {
    const paid = balances.get(order.id) ?? 0;
    const due = Math.max(0, order.amount - paid);
    const overdue = due > 0 && Boolean(order.payment_due && order.payment_due < today);
    return {order, paid, due, overdue, spent:spent.get(order.id) ?? 0};
  }) : [];
  if(query.late==='1') projectRows.sort((a,b)=>Number(b.overdue)-Number(a.overdue));
  const lockedProjects = new Set(tab === 'expenses' && user.role === 'manager'
    ? orders.filter(order=>expenseLocked(order,today)).map(order=>order.id) : []);
  const sectionTitle = tabs[tab as keyof typeof tabs];
  return <main className="workspace-shell crm-v2" data-crm-view={activeTab}>
    {header}
    <div className="crm workspace-content">
    {identity}
    {tab !== 'orders' && <h1>{sectionTitle}</h1>}
    <div className="crm-view" key={tab}>
    {tab==='expenses'&&<p className="cc-note">Chọn dự án để xem phiếu. Chi phí từ chấm công tự cập nhật theo ca, tránh nhập lại nhân công.</p>}
    {(tab !== 'orders' || (!selected && query.new !== '1')) && alerts}
    {tab === 'overview' && <div className="crm-toolbar">
      <strong>{dateLabel(start)} — {dateLabel(end)}</strong><nav className="crm-nav" aria-label="Kỳ báo cáo">{[['day', 'Hôm nay'], ['week', 'Tuần này'], ['month', 'Tháng này'], ['year', 'Năm nay']].map(([key, label]) =>
        <Link key={key} href={crmPath(tab)+'?range='+key} aria-current={range === key ? 'page' : undefined}>{label}</Link>)}</nav>
    </div>}
    {tab === 'overview' && <>
      <Link className="button compact outline" href="/crm/tai-chinh">Kế toán · Sổ quỹ và lợi nhuận →</Link>
      <div className="crm-metrics">{[
        ['Giá trị dự án chốt', currency(summary.booked)], ['Đã thu trong kỳ', currency(summary.collected)],
        ['Còn phải thu đến cuối kỳ', currency(summary.outstanding)],
        ['Chi phí ghi nhận trong kỳ', orderExpensesUnavailable || legacyExpensesUnavailable ? 'Chưa tải được' : currency(spending)],
      ].map(([label, value],index) => <section className="crm-card" data-tone={['blue','green','amber','violet'][index]} key={label}><p>{label}</p><strong>{value}</strong></section>)}</div>
      <FinancialPanel profit={periodOrders.reduce((n,o)=>n+projectAmounts(o,spent.get(o.id)??0).company,0)} booked={summary.booked} received={summary.collected} spent={orderExpensesUnavailable||legacyExpensesUnavailable?null:spending} due={summary.outstanding} orders={orders} paid={balances} cutoff={end<today?end:today}/>
      <section className="crm-card crm-stage-chart"><h2>Tiến độ đơn chốt trong kỳ</h2>
        {stages.map(stage=>{
          const count = periodOrders.filter(order=>order.status === stage).length;
          return <div key={stage}><span>{stage}</span><meter min={0} max={Math.max(1,periodOrders.length)} value={count} aria-label={stage}/><strong>{count}</strong></div>;
        })}
      </section>
      <WorkDashboard orders={orders} today={today}/>
    </>}
    {tab === 'orders' && <>
      <div className="crm-toolbar workspace-title"><h1>Dự án</h1><div className="crm-action-group"><ExcelLink href={`/crm/export?${projectExport}`}/>{selected ? <><Link className="button compact outline" href={`/crm?tab=expenses&project=${selected.id}#phieu-chi`}>Xem sổ chi dự án</Link><Link className="button compact outline" href={projectListUrl + dateSuffix}>Quay lại danh sách</Link></> : <Link className="button compact" href="/crm?tab=orders&new=1#don-hang">Thêm đơn</Link>}</div></div>
      {(selected || query.new === '1') && <OrderForm key={selected?.id ?? 'new'} order={selected} employees={(employees ?? []).filter(item=>!item.archived_at || item.id===selected?.assignee_employee_id)} materials={(materials ?? []).filter(item=>!item.archived_at || selected?.material_ids?.includes(item.id))} payments={selectedPayments} today={today} feedback={alerts} paymentId={query.payment}/>}
      {selected && orderExpensesUnavailable && <p role="alert" className="crm-alert">Chưa tải được chi phí dự án. Bạn vẫn có thể xem và lưu đơn hàng.</p>}
      {selected && <details className="crm-card crm-project-finance crm-order-finance">
        <summary>Tài chính dự án</summary>
        <dl>{Object.entries({
          'Tổng tiền dự án (trước thuế)':selected.amount,
          'Đã thu':balances.get(selected.id) ?? 0,
          'Còn phải thu':Math.max(0,selected.amount - (balances.get(selected.id) ?? 0)),
          ...(orderExpensesUnavailable ? {} : {
          'Chi phí ghi nhận':spent.get(selected.id) ?? 0,
          'Lãi dự kiến trước hoa hồng và thuế':projectAmounts(selected,spent.get(selected.id) ?? 0).net,
          'Hoa hồng quản lý':projectAmounts(selected,spent.get(selected.id) ?? 0).commission,
          'Phần doanh nghiệp':projectAmounts(selected,spent.get(selected.id) ?? 0).company,
          }),
        }).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{currency(value)}</dd></div>)}</dl>
      </details>}
      {selected && <ProjectOverview order={selected} payments={selectedPayments}
        expenses={expenses.filter(expense => expense.order_id === selected.id)}
        sheets={sheets.filter(sheet => sheet.order_id === selected.id)}
        taxRate={planningTaxRate()} spent={orderExpensesUnavailable || legacyExpensesUnavailable ? null : spent.get(selected.id) ?? 0}/>}
      {selected && user.role === 'senior' && <section className="crm-card crm-order-delete">
        <form action={deleteOrder}>
          <input type="hidden" name="id" value={selected.id}/>
          <DeleteOrderButton title={selected.title}/>
        </form>
      </section>}
      {!selected && <section className="crm-card">
        <form className="crm-filter crm-time-filter" action="/crm" aria-label="Lọc dự án theo ngày chốt đơn">
          <input type="hidden" name="tab" value="orders"/>
          <input name="q" aria-label="Tìm đơn" placeholder="Tìm theo đơn, khách hàng, SĐT" defaultValue={query.q}/>
          <select name="status" aria-label="Trạng thái" defaultValue={query.status}><option value="">Tất cả trạng thái</option>{stages.map(stage => <option key={stage}>{stage}</option>)}</select>
          <DateRangeFields range={dateFilter}/>
          <button className="button compact">Lọc</button>
          {(dateFilter.active || dateFilter.error) && <Link className="button compact outline" href={projectListUrl}>Bỏ lọc ngày</Link>}
        </form>
        {dateFilter.error ? <p className="crm-alert" role="alert">{dateFilter.error}</p> : <p className="crm-filter-note">Lọc theo ngày chốt đơn. Số thu chi là lũy kế của các dự án hiển thị.</p>}
        <div className="cc-strip"><b>{projectRows.length} / {orders.length} dự án</b><span>Còn thu <b>{currency(projectRows.reduce((n,r)=>n+r.due,0))}</b></span><span className="cc-low">{projectRows.filter(r=>r.overdue).length} quá hạn</span></div>
        {query.late==='1'&&<p className="cc-note">Dự án quá hạn được xếp trước. <a href="/crm?tab=orders">Bỏ ưu tiên</a></p>}
        {projectRows.length ? <div className="crm-table crm-project-table"><table><thead><tr>{['Dự án', 'Tiến độ', 'Lịch thi công', 'Giá trị', 'Đã thu', 'Đã chi', 'Còn phải thu'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead><tbody>
          {projectRows.map(({order, paid, due, overdue, spent}) => <tr key={order.id}>
            <td data-label="Dự án" className="crm-project-name">
              <Link href={orderUrl(order.id) + dateSuffix + (query.q ? `&q=${encodeURIComponent(query.q)}` : '') + (query.status ? `&status=${encodeURIComponent(query.status)}` : '')}>{order.title}</Link>
              {order.order_code && <small>{order.order_code}</small>}
              <small>{[order.source, order.assignee].filter(Boolean).join(' · ')}</small>
            </td>
            <td data-label="Tiến độ"><QuickProgress key={query.error ?? 'ok'} order={order} q={query.q} status={query.status}/></td>
            <td data-label="Lịch thi công"><strong>{order.install_day ? dateLabel(order.install_day) : 'Chưa lên lịch'}</strong>
              {order.install_end_day && order.install_end_day !== order.install_day && <small>Đến {dateLabel(order.install_end_day)} · {installDuration(order)} ngày</small>}
            </td>
            <td data-label="Giá trị" className="crm-project-money"><strong>{currency(order.amount)}</strong></td>
            <td data-label="Đã thu" className="crm-project-money crm-project-paid"><strong>{currency(paid)}</strong></td>
            <td data-label="Đã chi" className="crm-project-money"><strong>{orderExpensesUnavailable ? '—' : currency(spent)}</strong></td>
            <td data-label="Còn phải thu" className="crm-project-money crm-project-due" data-overdue={overdue}>
              <strong>{currency(due)}</strong>
              {due > 0 && order.payment_due && <small>{overdue ? 'Quá hạn' : 'Hẹn thu'} · {dateLabel(order.payment_due)}</small>}
            </td>
          </tr>)}
        </tbody></table></div> : <p>Chưa có đơn hàng phù hợp.</p>}
      </section>}
    </>}
    {tab === 'expenses' && <>
      {orderExpensesUnavailable ? <p role="alert" className="crm-alert">Chưa tải được phiếu chi. Kiểm tra migration crm-expense-sheets.sql trên Supabase.</p>
        : <ExpenseSheets key={JSON.stringify([query.sheet,query.project,query.from,query.to,query.allSheets])} newId={crypto.randomUUID()} walletBalances={walletRows ? Object.fromEntries(walletRows.map(row=>[row.id,Number(row.balance)])) : null} orders={orders} materials={(materials ?? []).filter(item=>!item.archived_at)} employees={(employees ?? []).filter(item=>!item.archived_at).map(({id,name,code,daily_rate})=>({id,name,code,daily_rate}))} sheets={sheets} expenses={expenses} legacyUnavailable={legacyExpensesUnavailable} today={today} selectedId={query.sheet} projectId={query.project} from={query.from} to={query.to} showAll={query.allSheets === '1'} lockedProjects={lockedProjects}/>}
    </>}
    {tab === 'customers' && <CustomerTable orders={orders}/>}
    {tab === 'calendar' && <MonthCalendar orders={orders} today={today} requestedMonth={query.month}/>}
    </div>
    </div>
  </main>;
}
