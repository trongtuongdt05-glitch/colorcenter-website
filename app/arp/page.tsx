import Link from "next/link";
import { Board } from "./board";
import "./v8.css";
import { Field, ClockFields } from "./fields";

import { Ops, notices } from "./ops";
import { Payroll } from "./payroll";
import type { Rate } from "./pay-model";
import { Files } from "./files";
import { Brand, Icon, Popup, Chart } from "./ui";
import { Detail } from "./detail";
import "./arp.css";
import "./v4.css";
import "./v5.css";
import "./v6.css";
import "./v7.css";
import { Modules, Revise } from "./modules";

import { currentCrmUser, crmRoleNames } from "../../lib/crm-auth";
import { loadCalendar, load, read, type Entry } from "./store";
import { post } from "./actions";
import Quotes from "./quotes";
import { currency as cash, dateLabel as date, vietnamDay } from "./format";
import type { ReactNode } from "react";
export const metadata = {
  title: "Color C ARP • Điều hành xưởng",
  robots: { index: false, follow: false },
};
const names: Record<string, string> = {
  customer: "Khách hàng",
  project: "Dự án",
  order: "Đơn đặt hàng",
  sign: "Hợp đồng",
  change: "Phụ lục",
  receipt: "Thu tiền",
  expense: "Chi trực tiếp",
  supplier: "Nhà cung cấp",
  item: "Vật tư",
  stockin: "Nhập kho",
  stockout: "Xuất kho",
  shift: "Chấm công",
};
const groups = [
  ["TỔNG QUAN", "home"],
  [
    "KHÁCH HÀNG & BÁN HÀNG",
    "customer",
    "project",
    "quotes",
    "order",
    "sign",
    "change",
    "files",
  ],
  ["ĐIỀU HÀNH", "production", "search", "alerts", "tasks", "docs"],
  [
    "TÀI CHÍNH",
    "debt",
    "receipt",
    "expense",
    "invoices",
    "profit",
    "report",
    "annual",
    "finance",
  ],
  ["KHO & MUA HÀNG", "item", "stockin", "stockout", "supplier", "payable"],
  ["NHÂN SỰ", "calendar", "team", "shift", "times", "pay"],
  ["HỆ THỐNG", "edit", "audit", "accounts"],
];
const labels: Record<string, string> = {
  ...names,
  calendar: "Lịch chấm công",
  production: "Tiến độ sản xuất",
  search: "Tìm kiếm",
  alerts: "Nhắc việc",
  docs: "Kho tài liệu",
  finance: "Tổng hợp tài chính",
  edit: "Sửa dữ liệu",
  annual: "Kết quả năm",
  team: "Hồ sơ nhân viên",
  times: "Bảng công tháng",
  payable: "Nợ nhà cung cấp",
  files: "Hồ sơ công trình",
  tasks: "Lịch thi công",
  invoices: "Hóa đơn",
  report: "Báo cáo tháng",
  pay: "Bảng lương",
  audit: "Nhật ký phiếu",
  accounts: "Phân quyền",
  home: "Tổng quan",
  quotes: "Báo giá",
  debt: "Công nợ",
  profit: "Lãi lỗ công trình",
};
function table(cols: string[], rows: ReactNode[][]) {
  return rows.length ? (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {cols.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, j) => (
                <td key={j}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p>Chưa có dữ liệu.</p>
  );
}
function field(name: string, title: string, type = "text", min?: number) {
  return (
    <label>
      {title}
      <Field
        name={name}
        required
        type={type}
        maxLength={300}
        min={min}
        step={name === "qty" ? "0.001" : undefined}
      />
    </label>
  );
}
function select(
  name: string,
  title: string,
  options: { id: string; name: string }[],
  initial = "",
) {
  return (
    <label>
      {title}
      <select
        name={name}
        required
        defaultValue={options.some((x) => x.id === initial) ? initial : ""}
      >
        <option value="" disabled>
          {options.length ? "Chọn…" : "Chưa có dữ liệu"}
        </option>
        {options.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name}
          </option>
        ))}
      </select>
    </label>
  );
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const u = await currentCrmUser(),
    p = await searchParams;
  const brand = <Brand />;
  if (!u)
    return (
      <main className="arp login">
        <form action="/api/admin-session" method="post">
          {brand}
          <h1>Đăng nhập</h1>
          <p>Hệ thống điều hành xưởng</p>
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
          {p.loi && <p role="alert">Kiểm tra kết nối và tài khoản Color C.</p>}
          <button>Đăng nhập →</button>
        </form>
      </main>
    );
  const staff = u.role === "staff",
    today = vietnamDay(new Date()),
    allowed = staff
      ? [
          [
            "CÁ NHÂN",
            "calendar",
            "search",
            "alerts",
            "tasks",
            "shift",
            "times",
            "pay",
          ],
        ]
      : groups
          .map(([title, ...tabs]) => [
            title,
            ...tabs.filter((t) =>
              t === "accounts"
                ? u.owner
                : t === "edit" || t === "audit" || t === "team"
                  ? u.role === "senior"
                  : true,
            ),
          ])
          .filter((g) => g.length > 1),
    tab = allowed.some((g) => g.slice(1).includes(p.tab))
      ? p.tab
      : staff
        ? "tasks"
        : "home",
    month = /^20\d\d-(0[1-9]|1[0-2])$/.test(p.month)
      ? p.month
      : today.slice(0, 7);
  const calendar = tab === "calendar";
  const [db,rates,roster] = await Promise.all([
    (calendar ? loadCalendar(staff ? u.id : "",month) : load(staff ? u.id : "")).catch(()=>null),
    tab==="shift" && u.role==="senior" ? read<Rate>("staff_rates").catch(()=>[]) : [],
    calendar ? read<Pick<Rate,"id"|"name">>("staff_rates","&select=id,name"+(staff?"&id=eq."+u.id:"")).catch(()=>null) : []
  ]);
  const notices7 = db && !calendar
    ? await notices(db, staff ? u.email.toLowerCase() : "", today)
    : { tasks: null, alerts: [] };
  const render = () => {
    if (!db)
      return (
        <section role="alert">
          Chưa kết nối được dữ liệu ARP. Kiểm tra Supabase và chạy
          supabase/arp.sql.
        </section>
      );
    const { projects, contacts, entries, items, quotes } = db;
    if (tab === "calendar" || (tab === "production" && !staff))
      return (
        <Board roster={roster}
          {...{
            tab,
            projects,
            entries,
            p,
            today,
            month,
            staff,
            user: u.id,
            name: u.name,
          }}
        />
      );
    if (["search", "alerts", "finance", "docs", "edit"].includes(tab))
      return (
        <Ops
          {...{
            db,
            p,
            tab,
            today,
            month,
            staff,
            senior: u.role === "senior",
            ...notices7,
          }}
        />
      );
    const editable = (kind: string, id: string, name: string) =>
      u.role === "senior" ? (
        <a href={"?tab=edit&kind=" + kind + "&id=" + id}>{name} ✎</a>
      ) : (
        name
      );
    if (["times", "pay", "annual", "team", "payable"].includes(tab))
      return <Payroll {...{ tab, u, entries, contacts, month, today, p }} />;
    if (["tasks", "invoices", "report", "audit", "accounts"].includes(tab))
      return <Modules {...{ tab, u, today, month, entries, projects }} />;
    const contact = (id: string) =>
      contacts.find((c) => c.id === id)?.name || "—";
    const jobs = projects.map((x) => ({
      ...x,
      name: "DA-" + x.code + " · " + x.title,
      customer: contact(x.customer),
    }));
    const project = (id: string) => jobs.find((j) => j.id === id)?.name || "—";
    const sum = (es: Entry[], ...k: string[]) =>
      es.reduce((s, e) => s + (k.includes(e.kind) ? e.amount : 0), 0);
    const rows = jobs.map((j) => {
      const es = entries.filter((e) => e.project === j.id),
        total = sum(es, "order", "change"),
        paid = sum(es, "receipt"),
        spent = sum(es, "expense", "stockout", "shift");
      return {
        ...j,
        total,
        paid,
        spent,
        left: total - paid,
        order: es.find((e) => e.kind === "order"),
        signed: es.find((e) => e.kind === "sign"),
      };
    });
    if (tab === "files" && !staff)
      return (
        <Files
          jobs={rows}
          entries={entries}
          quotes={quotes}
          p={p}
          today={today}
        />
      );
    const selected = rows.find((r) => r.id === p.detail);
    if (selected && !staff && tab === "project")
      return (
        <Detail
          r={selected}
          names={names}
          events={entries.filter((e) => e.project === selected.id)}
          quotes={quotes.filter((q) => q.project_id === selected.id)}
        />
      );
    const stock = items.map((i) => {
      const es = entries.filter((e) => e.item === i.id);
      return {
        ...i,
        qty:
          Math.round(
            es.reduce(
              (s, e) => s + (e.kind === "stockin" ? e.qty : -e.qty),
              0,
            ) * 1000,
          ) / 1000,
        value: sum(es, "stockin") - sum(es, "stockout"),
      };
    });
    const form = (fields: ReactNode, btn = "Lưu") => {
      const node = (
        <form className="entry" action={post}>
          <input type="hidden" name="token" value={crypto.randomUUID()} />
          <input type="hidden" name="kind" value={tab} />
          <input type="hidden" name="tab" value={tab} />
          {fields}
          <button>{btn}</button>
        </form>
      );
      return ["customer", "supplier", "project", "item"].includes(tab) ? (
        <Popup label={"Thêm " + labels[tab].toLowerCase()}>{node}</Popup>
      ) : (
        node
      );
    };
    if (tab === "quotes")
      return (
        <Quotes
          key={p.quote || p.job || "list"}
          list={quotes}
          initial={p.job}
          selected={Number(p.quote)}
          jobs={jobs}
          senior={u.role === "senior"}
          create={p.new === "1"}
          pending={p.pending === "1"}
        />
      );
    if (tab === "customer" || tab === "supplier")
      return (
        <section>
          <h2>{labels[tab]}</h2>
          {p.focus && <a href={"?tab=" + tab}>Xem tất cả ↗</a>}
          {form(
            <>
              {field("name", "Tên")}
              {field("phone", "Điện thoại", "tel")}
              {field("address", "Địa chỉ")}
            </>,
          )}
          {table(
            [
              "Tên",
              "Điện thoại",
              "Địa chỉ",
              tab === "customer" ? "Số dự án" : "Giá trị nhập",
            ],
            contacts
              .filter((c) => c.kind === tab && (!p.focus || p.focus === c.id))
              .map((c) => [
                editable(tab, c.id, c.name),
                c.phone,
                c.address,
                tab === "customer"
                  ? projects.filter((x) => x.customer === c.id).length
                  : cash(
                      sum(
                        entries.filter((e) => e.supplier === c.id),
                        "stockin",
                      ),
                    ),
              ]),
          )}
        </section>
      );
    if (tab === "item")
      return (
        <section>
          <h2>Danh mục vật tư</h2>
          {p.focus && <a href="?tab=item">Xem tất cả ↗</a>}
          {form(
            <>
              {field("name", "Tên và quy cách")}
              {field("unit", "Đơn vị")}
              {field("minimum", "Tồn tối thiểu", "number", 0)}
            </>,
          )}
          {table(
            ["Vật tư", "ĐVT", "Tồn kho", "Tối thiểu", "Giá trị", "Trạng thái"],
            stock
              .filter((i) => !p.focus || p.focus === i.id)
              .map((i) => [
                editable("item", i.id, i.name),
                i.unit,
                i.qty,
                i.minimum,
                cash(i.value),
                i.qty <= i.minimum ? (
                  <b className="red">Cần nhập</b>
                ) : (
                  "Còn hàng"
                ),
              ]),
          )}
        </section>
      );
    if (["project", "profit", "home", "debt"].includes(tab)) {
      const ordered = rows.filter((x) => x.order),
        month = entries.filter((e) => e.day.startsWith(today.slice(0, 7)));
      const trend = Array.from({ length: 6 }, (_, i) => {
        const d = new Date(today.slice(0, 7) + "-01T00:00:00Z");
        d.setUTCMonth(d.getUTCMonth() + i - 5);
        const month = d.toISOString().slice(0, 7);
        const list = entries.filter((e) => e.day.startsWith(month));
        return {
          month,
          received: sum(list, "receipt"),
          cost: sum(list, "expense", "stockout", "shift"),
        };
      });
      const dueSoon = ordered
        .filter((j) => j.left > 0)
        .sort((a, b) => a.due.localeCompare(b.due))
        .slice(0, 4);
      const visible = (
        tab === "project"
          ? rows
          : tab === "debt"
            ? ordered.filter((x) => x.left > 0 && (!p.late || x.due < today))
            : ordered
      ).filter(
        (x) =>
          (!p.job || p.job === x.id) &&
          (x.name + " " + x.customer)
            .toLowerCase()
            .includes(String(p.q || "").toLowerCase()),
      );
      const cards = [
        ["order", "Giá trị đơn và phụ lục", sum(entries, "order", "change")],
        ["debt", "Công nợ chưa thu", ordered.reduce((s, x) => s + x.left, 0)],
        ["receipt", "Đã thu tháng này", sum(month, "receipt")],
        ["expense", "Chi trực tiếp tháng này", sum(month, "expense")],
      ] as const;
      return (
        <>
          {tab === "home" && (
            <>
              <div className="hero">
                <div>
                  {date(today)}
                  <h1>Xin chào, {u.name}</h1>
                  {jobs.length} dự án · {ordered.length} đơn hàng
                </div>
                <a href="?tab=customer">＋ Thêm khách hàng</a>
              </div>
              <div className="cards">
                {cards.map(([t, k, v]) => (
                  <a key={t} href={"?tab=" + t}>
                    {k}
                    <b>{cash(v)}</b>
                  </a>
                ))}
              </div>
              <div className="split4">
                <Chart data={trend} />
                <section>
                  <div className="bar">
                    <h2>Lịch thu tiền</h2>
                    <a href="?tab=debt">Tất cả ↗</a>
                  </div>
                  {dueSoon.map((j) => (
                    <a
                      key={j.id}
                      className="line4"
                      href={"?tab=project&detail=" + j.id}
                    >
                      <div>
                        {j.title}
                        <small className={j.due < today ? "late4" : ""}>
                          {j.due < today ? "Quá hạn · " : ""}
                          {date(j.due)}
                        </small>
                      </div>
                      <b>{cash(j.left)}</b>
                    </a>
                  ))}
                  {!dueSoon.length && <p>Không có khoản cần thu.</p>}
                </section>
              </div>
              <div className="flags">
                <a href="/arp/lich">Lịch chấm công ↗</a>
                <a href="?tab=finance">Tổng hợp tài chính ↗</a>
                <a href="?tab=shift">
                  Ca chờ duyệt ·{" "}
                  {
                    entries.filter((e) => e.kind === "shift" && !e.approved)
                      .length
                  }
                </a>
                <a href="?tab=debt&late=1">
                  Nợ quá hạn ·{" "}
                  {ordered.filter((x) => x.left && x.due < today).length}
                </a>
                <a href="?tab=quotes&pending=1">
                  Chờ duyệt ·{" "}
                  {quotes.filter((q) => q.state === "Chờ duyệt").length}
                </a>
                <a href="?tab=item">
                  Vật tư cần nhập ·{" "}
                  {stock.filter((i) => i.qty <= i.minimum).length}
                </a>
              </div>
            </>
          )}
          {tab === "project" && (
            <section className="bar">
              {form(
                <>
                  {select(
                    "customer",
                    "Khách hàng",
                    contacts.filter((c) => c.kind === "customer"),
                  )}
                  {field("name", "Tên công trình")}
                  {field("address", "Địa chỉ thi công")}
                  {field("due", "Hạn thu tiền", "date")}
                </>,
              )}
              <a href="?tab=quotes&new=1">＋ Lập báo giá</a>
            </section>
          )}
          <section>
            <div className="bar">
              <h2>
                {tab === "home" ? "Theo dõi đơn hàng" : labels[tab]} ·{" "}
                {visible.length}
              </h2>
              <form>
                <input type="hidden" name="tab" value={tab} />
                {p.late && <input type="hidden" name="late" value="1" />}
                <input
                  name="q"
                  placeholder="Công trình, khách hàng"
                  defaultValue={p.q}
                />
                <button>Tìm</button>
              </form>
            </div>
            {table(
              [
                "Công trình",
                "Khách hàng",
                "Trạng thái",
                "Hạn thu",
                "Giá trị",
                "Đã thu",
                "Còn lại",
                "Chi phí",
                "Chênh lệch",
              ],
              visible.map((r) => [
                <>
                  <a href={"?tab=project&detail=" + r.id}>{r.name} ↗</a>
                  <small>
                    {r.address}{" "}
                    {u.role === "senior" && editable("project", r.id, "Sửa")}
                  </small>
                </>,
                r.customer,
                r.signed ? "Đã ký" : r.order ? "Đặt hàng" : "Dự án",
                <span className={r.left && r.due < today ? "red" : ""}>
                  {date(r.due)}
                </span>,
                cash(r.total),
                cash(r.paid),
                cash(r.left),
                cash(r.spent),
                <b className={r.total < r.spent ? "red" : ""}>
                  {cash(r.total - r.spent)}
                </b>,
              ]),
            )}
            <p>
              Chênh lệch tạm tính theo tổng đơn gồm VAT và phụ lục, trừ chi trực
              tiếp, giá vốn xuất kho và tiền công đã duyệt.
            </p>
          </section>
        </>
      );
    }
    const available = quotes.filter(
      (q) =>
        (!p.job || q.project_id === p.job) &&
        (!p.quote || Number(p.quote) === q.id) &&
        q.state === "Đã duyệt" &&
        rows.some((j) => j.id === q.project_id && !j.order),
    );
    const eligible = rows.filter((r) =>
      tab === "sign"
        ? r.order && !r.signed
        : tab === "receipt"
          ? r.left > 0
          : tab === "change"
            ? r.signed
            : true,
    );
    const history = entries.filter(
      (e) =>
        e.kind === tab &&
        (tab !== "shift" || !p.day || e.day === p.day) &&
        (!p.job || e.project === p.job),
    );
    const canRevise =
      u.role === "senior" &&
      ["receipt", "expense", "shift", "stockin", "stockout"].includes(tab);
    const stockTab = ["stockin", "stockout"].includes(tab);
    return (
      <>
        <section>
          <h2>{labels[tab]}</h2>
          {tab === "shift" && <a href="/arp/lich">Mở lịch chấm công ↗</a>}
          {p.focus && <a href={"?tab=" + tab}>Xem tất cả ↗</a>}
          {tab === "order" && (
            <p>
              Chọn báo giá đã duyệt có gắn dự án. Mỗi dự án chốt một đơn. Với
              báo giá cũ, nhân bản và chọn dự án trước khi gửi duyệt.
            </p>
          )}
          {tab === "expense" && (
            <p>
              Chỉ nhập chi phí ngoài kho. Vật tư xuất kho đã tự tính vào công
              trình.
            </p>
          )}
          {tab === "stockout" && (
            <p>
              Giá vốn tính theo đơn giá bình quân tồn tại thời điểm ghi phiếu.
            </p>
          )}
          {tab === "order"
            ? available.map((q) => (
                <div key={q.id}>
                  {form(
                    <>
                      <input
                        type="hidden"
                        name="project"
                        value={q.project_id!}
                      />
                      <input type="hidden" name="quote" value={q.id} />
                      <input type="hidden" name="note" value={"BG-" + q.id} />
                      <b>
                        BG-{q.id} · {project(q.project_id!)} · {cash(q.total)}
                      </b>
                    </>,
                    "Chốt đơn",
                  )}
                </div>
              ))
            : form(
                <>
                  {tab !== "stockin" &&
                    select("project", "Dự án", eligible, p.job)}
                  {stockTab &&
                    select(
                      "item",
                      "Vật tư",
                      stock.map((i) => ({
                        ...i,
                        name: i.name + " · " + i.qty + " " + i.unit,
                      })),
                    )}
                  {tab === "stockin" &&
                    select(
                      "supplier",
                      "Nhà cung cấp",
                      contacts.filter((c) => c.kind === "supplier"),
                    )}
                  {stockTab && field("qty", "Số lượng", "number", 0.001)}
                  {tab === "shift" && <ClockFields />}
                  {["stockin", "expense", "receipt", "change"].includes(tab) &&
                    field(
                      "amount",
                      tab === "change"
                        ? "Tăng (+) / giảm (−) đ"
                        : "Tổng tiền (đ)",
                      "number",
                      tab === "change" ? undefined : 1,
                    )}
                  <label>
                    Ngày
                    <Field
                      type="date"
                      name="day"
                      required
                      key={p.day || today}
                      defaultValue={
                        tab === "shift" && p.day && p.day <= today
                          ? p.day
                          : today
                      }
                      max={today}
                    />
                  </label>
                  {field(
                    "note",
                    tab === "sign" ? "Số hợp đồng đã ký" : "Nội dung",
                  )}
                </>,
              )}
          {tab === "order" && !available.length && (
            <a href="?tab=quotes">Mở báo giá →</a>
          )}
        </section>
        <section>
          {p.job && <a href={"?tab=" + tab}>Xem tất cả ↗</a>}
          {tab === "shift" && (
            <div className="bar">
              <a href="/arp/lich">Lịch chấm công ↗</a>
              <a href="?tab=shift">Tất cả ca ↗</a>
            </div>
          )}
          {stockTab && (
            <p>
              Chỉ sửa hoặc hủy phiếu mới nhất còn hiệu lực của từng vật tư.
              Không giảm tổng nhập xuống dưới số đã trả nhà cung cấp.
            </p>
          )}
          <h2>Lịch sử · {history.length}</h2>
          {table(
            [
              "Ngày",
              tab === "stockin" ? "Nhà cung cấp" : "Dự án",
              ...(stockTab ? ["Vật tư"] : []),
              "Nội dung",
              "Người ghi",
              ...(tab === "shift"
                ? ["Vào – ra", "Giờ thường"]
                : stockTab
                  ? ["SL"]
                  : []),
              ...(tab === "shift"
                ? ["Tăng ca", "Tiền công"]
                : tab === "sign"
                  ? []
                  : ["Giá trị"]),
              ...(["receipt", "expense"].includes(tab) ? ["Bản in"] : []),
              ...(canRevise ? ["Thao tác"] : []),
            ],
            history.map((e) => [
              date(e.day),
              e.supplier ? contact(e.supplier) : project(e.project),
              ...(stockTab ? [items.find((i) => i.id === e.item)?.name] : []),
              e.note,
              e.actor,
              ...(tab === "shift"
                ? [
                    e.clock_in
                      ? e.clock_in.slice(0, 5) +
                        " – " +
                        e.clock_out?.slice(0, 5)
                      : "—",
                    +e.qty.toFixed(3),
                  ]
                : stockTab
                  ? [e.qty]
                  : []),
              ...(tab === "shift"
                ? [
                    +e.overtime.toFixed(3),
                    e.approved ? cash(e.amount) : "Chờ duyệt",
                  ]
                : tab === "sign"
                  ? []
                  : [cash(e.amount)]),
              ...(["receipt", "expense"].includes(tab)
                ? [
                    <a href={"?tab=files&job=" + e.project + "&slip=" + e.id}>
                      In phiếu ↗
                    </a>,
                  ]
                : []),
              ...(canRevise
                ? [
                    <Revise
                      e={e}
                      tab={tab}
                      profile={rates.find((r) => r.id === e.author)}
                    />,
                  ]
                : []),
            ]),
          )}
        </section>
      </>
    );
  };
  const counts: Record<string, number> =
    staff || !db || calendar
      ? {}
      : {
          quotes: db.quotes.filter((q) => q.state === "Chờ duyệt").length,
          shift: db.entries.filter((e) => e.kind === "shift" && !e.approved)
            .length,
        };
  const nav = (
    <nav className="menu4">
      {brand}
      {allowed.map(([title, ...tabs]) => (
        <div key={title}>
          <small>{title}</small>
          {tabs.map((t) => (
            <Link prefetch={false} key={t} className={tab === t ? "on" : ""} href={t==="calendar"?"/arp/lich":"/arp?tab=" + t}>
              <Icon name={t} />
              {labels[t]}
              {counts[t] > 0 && <strong>{counts[t]}</strong>}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
  return (
    <main className="arp shell">
      <aside>{nav}</aside>{" "}
      <article>
        <header>
          <Popup label="Danh mục" nav>
            {nav}
          </Popup>
          <img
            className="mobile4"
            src="/media/logo.png"
            width={36}
            height={36}
            alt="Color C"
          />
          <b>{labels[tab]}</b>
          <a className="shortcut7" aria-label="Tìm kiếm" href="/arp?tab=search">
            <Icon name="search" />
          </a>
          <a className="shortcut7" aria-label="Nhắc việc" href="/arp?tab=alerts">
            <Icon name="alerts" />
            {!calendar && notices7.alerts.length}
          </a>
          <span>
            {u.name} · {crmRoleNames[u.role]}
          </span>
          <form action="/api/admin-session" method="post">
            <input type="hidden" name="area" value="arp" />
            <button name="action" value="logout">
              Đăng xuất
            </button>
          </form>
        </header>
        {p.stale && (
          <section role="alert">
            Chưa lưu. Tải lại bản ghi để kiểm tra thay đổi và cấu hình SQL V7.
          </section>
        )}
        {p.fileError && (
          <section role="alert">
            Chưa lưu tài liệu. Chọn một file PDF, JPG hoặc PNG tối đa 4 MB hoặc
            một liên kết HTTPS. Kiểm tra cấu hình kho V7.
          </section>
        )}
        {p.failed && (
          <section role="alert">
            Chưa lưu. Kiểm tra kỳ lương, ngày, số dư và cấu hình SQL V6.
          </section>
        )}
        {p.error && tab === "shift" && (
          <section role="alert">
            Kiểm tra kỳ lương đã khóa, ca trùng hoặc tổng giờ vượt 24 giờ.
          </section>
        )}
        {p.error && ["stockin", "stockout"].includes(tab) && (
          <section role="alert">
            Kiểm tra thứ tự phiếu, tồn kho và số đã trả nhà cung cấp.
          </section>
        )}
        {p.error && !["shift", "stockin", "stockout"].includes(tab) && (
          <section role="alert">
            Chưa lưu. Tải lại để kiểm tra quyền, dữ liệu trùng, công nợ hoặc tồn
            kho.
          </section>
        )}
        {p.ok && <p role="status">Đã lưu thành công.</p>}
        {render()}
      </article>
    </main>
  );
}
