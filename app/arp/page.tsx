import "./arp.css";
import { currentCrmUser, crmRoleNames } from "../../lib/crm-auth";
import { allRows } from "../crm/data";
import {
  type Order,
  type Payment,
  type Expense,
  vietnamDay,
  dateLabel,
  currency,
  orderUrl,
  projectAmounts,
} from "../crm/model";
import type { ExpenseSheet } from "../crm/expense-sheet-model";
import { expenseProjectTotals } from "../crm/expense-projects";
import type { Quote } from "./math";
import Quotes from "./quotes";
export const metadata = {
  title: "Color C · ARP",
  robots: { index: false, follow: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const u = await currentCrmUser(),
    p = await searchParams;
  const brand = (
    <strong className="brand">
      Color C <i>ARP</i>
    </strong>
  );
  if (!u)
    return (
      <main className="arp login">
        <form action="/api/admin-session" method="post">
          {brand}
          <h1>Đăng nhập</h1>
          <p>Dùng tài khoản CRM Color C</p>
          <input type="hidden" name="area" value="arp" />
          <input
            name="email"
            type="email"
            required
            placeholder="Email"
            aria-label="Email"
          />
          <input
            name="password"
            type="password"
            required
            placeholder="Mật khẩu"
            aria-label="Mật khẩu"
          />
          {p.loi && (
            <p role="alert">
              {p.loi === "cau-hinh"
                ? "Thiếu cấu hình Supabase."
                : "Kiểm tra kết nối và tài khoản CRM."}
            </p>
          )}
          <button>Đăng nhập →</button>
        </form>
      </main>
    );
  const staff = u.role === "staff",
    today = vietnamDay(new Date()),
    month = today.slice(0, 7);
  const tabs: Record<string, string> = {
    home: "Tổng quan",
    projects: "Dự án",
    quotes: "Báo giá",
    due: "Công nợ",
    late: "Nợ quá hạn",
    profit: "Lãi lỗ công trình",
    tasks: "Việc quá hạn",
  };
  const tab = Object.hasOwn(tabs, p.tab) ? p.tab : "home";
  const links = staff ? {} : tabs;
  let body = (
    <section>
      <h2>Công việc của tôi</h2>
      <a href="/crm/du-an">Xem việc được giao ↗</a>　
      <a href="/crm/cham-cong">Chấm công ↗</a>
    </section>
  );
  if (!staff) {
    const [orders, pays, expenses, sheets, quotes] = await Promise.all([
      allRows<Order>("crm_orders").catch(() => null),
      allRows<Payment>("crm_payments", { paid_day: "lte." + today }).catch(
        () => null,
      ),
      allRows<Expense>("crm_expenses", { expense_day: "lte." + today }).catch(
        () => null,
      ),
      allRows<ExpenseSheet>("crm_expense_sheets", {
        expense_day: "lte." + today,
      }).catch(() => null),
      allRows<Quote>("arp_quotes").catch(() => null),
    ]);
    const warning = (
      <section role="alert">
        Không tải đủ dữ liệu CRM. Kiểm tra kết nối và các bảng dự án, thu chi.
      </section>
    );
    if (tab === "quotes")
      body = quotes ? (
        <Quotes
          create={p.new === "1"}
          pending={p.pending === "1"}
          list={quotes.reverse()}
          jobs={(orders || []).map(({ id, title, customer }) => ({
            id,
            title,
            customer,
          }))}
          senior={u.role === "senior"}
        />
      ) : (
        <section role="alert">
          Chưa đọc được báo giá. Kiểm tra kết nối và chạy supabase/arp.sql.
        </section>
      );
    else if (!orders || !pays || !expenses || !sheets) body = warning;
    else {
      const costs = expenseProjectTotals(sheets, expenses),
        paid = new Map<string, number>();
      for (const a of pays)
        paid.set(a.order_id, (paid.get(a.order_id) || 0) + a.amount);
      const rows = orders
        .map((o) => {
          const collected = paid.get(o.id) || 0,
            spent = costs.get(o.id)?.spent || 0,
            due = Math.max(0, o.amount - collected);
          return {
            o,
            collected,
            spent,
            due,
            profit: projectAmounts(o, spent).company,
            late: !!(due && o.payment_due && o.payment_due < today),
            task: !o.task_done && !!o.task_due && o.task_due < today,
          };
        })
        .sort(
          (a, b) =>
            Number(b.late) - Number(a.late) ||
            b.o.closed_day.localeCompare(a.o.closed_day),
        );
      const shown = rows.filter(
        (r) =>
          (tab === "late"
            ? r.late
            : tab === "due"
              ? r.due
              : tab === "tasks"
                ? r.task
                : true) &&
          [r.o.customer, r.o.title, r.o.order_code, r.o.phone]
            .join(" ")
            .toLowerCase()
            .includes(String(p.q || "").toLowerCase()),
      );
      const sum = (fn: (r: (typeof rows)[number]) => number) =>
        currency(rows.reduce((a, r) => a + fn(r), 0));
      const cards = [
        ["Giá trị dự án", sum((r) => r.o.amount), "?tab=projects"],
        ["Còn phải thu", sum((r) => r.due), "?tab=due"],
        [
          "Đã thu tháng " + month.slice(5),
          currency(
            pays.reduce(
              (s, a) => s + (a.paid_day.startsWith(month) ? a.amount : 0),
              0,
            ),
          ),
          "/crm/tai-chinh",
        ],
        ["Lãi dự kiến", sum((r) => r.profit), "?tab=profit"],
      ];
      body = (
        <>
          {tab === "home" && (
            <>
              <div className="hero">
                <div>
                  {dateLabel(today)}
                  <h1>Xin chào, {u.name}</h1>Hôm nay có{" "}
                  {rows.filter((r) => r.task).length} công việc quá hạn.
                </div>
                <a href="?tab=quotes&new=1">＋ Lập báo giá</a>
              </div>
              <div className="cards">
                {cards.map(([k, v, url]) => (
                  <a key={k} href={url}>
                    {k}
                    <b>{v}</b>
                  </a>
                ))}
              </div>
              <div className="flags">
                <a href="?tab=late">
                  Nợ quá hạn · {rows.filter((r) => r.late).length}
                </a>
                <a href="?tab=tasks">
                  Việc quá hạn · {rows.filter((r) => r.task).length}
                </a>
                <a href="?tab=quotes&pending=1">
                  Chờ duyệt ·{" "}
                  {quotes
                    ? quotes.filter((q) => q.state === "Chờ duyệt").length
                    : "Chưa kết nối báo giá"}
                </a>
              </div>
            </>
          )}
          <section>
            <div className="bar">
              <h2>
                {tab === "home" ? "Theo dõi công trình" : tabs[tab]} ·{" "}
                {shown.length}
              </h2>
              <form>
                <input type="hidden" name="tab" value={tab} />
                <input
                  placeholder="Tên, mã, khách, điện thoại"
                  name="q"
                  defaultValue={p.q}
                />
                <button>Tìm</button>
              </form>
              <a href="/crm/du-an">Quản lý dự án ↗</a>
            </div>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      "Công trình / Khách hàng",
                      "Trạng thái",
                      tab === "tasks" ? "Việc cần làm" : "Hạn thu",
                      "Giá trị",
                      "Đã thu",
                      "Còn lại",
                      "Chi phí",
                      "Lãi dự kiến",
                    ].map((x) => (
                      <th key={x}>{x}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {shown.map(({ o, collected, spent, due, profit, late }) => (
                    <tr key={o.id}>
                      <td>
                        <a href={orderUrl(o.id)}>{o.title} ↗</a>
                        <small>{o.customer}</small>
                      </td>
                      <td>{o.status}</td>
                      <td className={late ? "red" : ""}>
                        {tab === "tasks"
                          ? o.next_task + " · " + dateLabel(o.task_due!)
                          : o.payment_due
                            ? dateLabel(o.payment_due)
                            : "—"}
                      </td>
                      {[o.amount, collected, due, spent, profit].map((n, i) => (
                        <td
                          key={i}
                          className={n < 0 || (i === 2 && late) ? "red" : ""}
                        >
                          {currency(n)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!shown.length && <p>Không có công trình phù hợp.</p>}
            <p>
              Lãi dự kiến = giá trị dự án − chi phí ghi nhận − hoa hồng quản lý.
              Chưa trừ thuế TNDN.
            </p>
          </section>
        </>
      );
    }
  }
  return (
    <main className="arp shell">
      <aside>
        {brand}
        {Object.entries(links).map(([id, label]) => (
          <a className={tab === id ? "on" : ""} key={id} href={"?tab=" + id}>
            {label}
          </a>
        ))}
        <small>COLOR C CRM ↗</small>
        {(staff
          ? ["du-an", "cham-cong", "so-quy"]
          : [
              "khach-hang",
              "du-an",
              "lich-thi-cong",
              "so-chi",
              "so-quy",
              "tai-chinh",
              "kho",
              "nhan-vien",
              "cham-cong",
              "luong",
              ...(u.role === "senior" ? ["tai-khoan"] : []),
            ]
        ).map((k, i) => (
          <a key={k} href={"/crm/" + k}>
            {
              (staff
                ? ["Công việc", "Chấm công", "Sổ quỹ"]
                : [
                    "Khách hàng",
                    "Quản lý dự án",
                    "Lịch thi công",
                    "Sổ chi",
                    "Sổ quỹ",
                    "Tài chính",
                    "Kho vật tư",
                    "Nhân viên",
                    "Chấm công",
                    "Bảng lương",
                    "Tài khoản",
                  ])[i]
            }
          </a>
        ))}
      </aside>
      <article>
        <header>
          <b>{staff ? "Nhân viên" : tabs[tab]}</b>
          <span>{crmRoleNames[u.role]}</span>
          <form action="/api/admin-session" method="post">
            <input type="hidden" name="area" value="arp" />
            <button name="action" value="logout">
              Đăng xuất
            </button>
          </form>
        </header>
        {body}
      </article>
    </main>
  );
}
