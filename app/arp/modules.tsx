import { read, type Entry, type Project } from "./store";
import { manage } from "./manage";
import { currency as cash, dateLabel as date } from "./format";
import {
  crmUser,
  crmRoleNames,
  crmRoles,
  type AuthUser,
} from "../../lib/crm-auth";
import { supabase } from "../../lib/supabase";
import type { ReactNode } from "react";
type Task = {
  id: string;
  title: string;
  project: string;
  starts: string;
  ends: string;
  assignee: string;
  done: boolean;
};
type Invoice = {
  id: string;
  project: string;
  party: string;
  day: string;
  net: number;
  vat: number;
  url: string;
  number: string;
  direction: string;
};
type Audit = {
  created_at: string;
  operation: string;
  person: string;
  reason: string;
  before_row: Entry;
  after_row: Entry;
};
function hidden(name: string, value: string | number) {
  return <input type="hidden" name={name} value={value} />;
}
function field(
  name: string,
  label: string,
  type = "text",
  value?: string | number,
) {
  return (
    <label>
      {label}
      <input
        required
        name={name}
        type={type}
        min={type === "number" ? 0 : undefined}
        defaultValue={value}
      />
    </label>
  );
}
function grid(head: string[], rows: ReactNode[][]) {
  return rows.length ? (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {head.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((v, j) => (
                <td key={j}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p>Chưa có dữ liệu trong kỳ này.</p>
  );
}
export function Revise({ e, tab }: { e: Entry; tab: string }) {
  const shift = e.kind === "shift";
  return (
    <details>
      <summary>
        {shift && !e.approved ? "Duyệt / Hủy" : shift ? "Hủy" : "Sửa / Hủy"}
      </summary>
      {(!shift || !e.approved) && (
        <form className="entry" action={manage}>
          {hidden("id", e.id)}
          {hidden("revision", e.revision)}
          {hidden("tab", tab)}
          {shift ? (
            <>
              {field("rate", "Đơn giá giờ", "number")}
              {field(
                "ot_rate",
                "Đơn giá giờ tăng ca",
                "number",
                e.overtime ? undefined : 0,
              )}
              {field("allowance", "Phụ cấp ca (đ)", "number", 0)}
              {hidden("reason", "Duyệt công")}
            </>
          ) : (
            <>
              {field("amount", "Số tiền mới", "number", e.amount)}
              {field("note", "Nội dung", "text", e.note)}
              {field("reason", "Lý do sửa")}
            </>
          )}
          <button name="op" value={shift ? "approve" : "edit"}>
            {shift ? "Duyệt công" : "Lưu sửa"}
          </button>
        </form>
      )}
      <form className="entry" action={manage}>
        {hidden("id", e.id)}
        {hidden("revision", e.revision)}
        {hidden("tab", tab)}
        {field("reason", "Lý do hủy")}
        <label>
          <input type="checkbox" required /> Xác nhận hủy
        </label>
        <button className="red" name="op" value="cancel">
          Hủy phiếu
        </button>
      </form>
    </details>
  );
}
type User = NonNullable<ReturnType<typeof crmUser>>;
export async function Modules({
  tab,
  u,
  today,
  month,
  entries,
  projects,
}: {
  tab: string;
  u: User;
  today: string;
  month: string;
  entries: Entry[];
  projects: Project[];
}) {
  const staff = u.role === "staff";
  if (staff && !["tasks", "pay"].includes(tab)) return null;
  const error = (
    <section role="alert">
      Không đọc được dữ liệu. Kiểm tra quyền tài khoản và SQL V3.
    </section>
  );
  const project = (id: string) =>
    projects.find((j) => j.id === id)?.title || "—";
  const pick = (
    <label>
      Dự án
      <select name="project" required defaultValue="">
        <option value="" disabled>
          Chọn công trình
        </option>
        {projects.map((j) => (
          <option key={j.id} value={j.id}>
            DA-{j.code} · {j.title}
          </option>
        ))}
      </select>
    </label>
  );
  const form = (
    op: string,
    children: ReactNode,
    btn: string,
    id = crypto.randomUUID() as string,
  ) => (
    <form className="entry" action={manage}>
      {hidden("id", id)}
      {hidden("tab", tab)}
      {hidden("month", month)}
      {hidden("op", op)}
      {children}
      <button>{btn}</button>
    </form>
  );
  const filter = (
    <form className="period">
      {hidden("tab", tab)}
      <input type="month" name="month" defaultValue={month} required />
      <button>Xem tháng</button>
    </form>
  );
  const es = entries.filter((e) => e.day.startsWith(month));
  const sum = (arr: Entry[], ...keys: string[]) =>
    arr.reduce((s, e) => s + (keys.includes(e.kind) ? e.amount : 0), 0);
  if (tab === "tasks") {
    const all = await read<Task>(
      "tasks",
      staff ? "&assignee=eq." + encodeURIComponent(u.email.toLowerCase()) : "",
    ).catch(() => null);
    if (!all) return error;
    const days = new Date(month + "-01T00:00:00Z");
    const offset = (days.getUTCDay() + 6) % 7;
    const count = new Date(
      Date.UTC(days.getUTCFullYear(), days.getUTCMonth() + 1, 0),
    ).getUTCDate();
    const tasks = all
      .filter(
        (t) => t.starts.slice(0, 7) <= month && t.ends.slice(0, 7) >= month,
      )
      .sort((a, b) => a.ends.localeCompare(b.ends));
    return (
      <>
        {!staff && (
          <section>
            <h2>Giao việc thi công</h2>
            {form(
              "task",
              <>
                {pick}
                {field("title", "Công việc")}
                {field("email", "Email tài khoản phụ trách", "email")}
                {field("starts", "Bắt đầu", "date", today)}
                {field("ends", "Hoàn thành", "date", today)}
              </>,
              "Giao việc",
            )}
            <small>
              Nhập đúng email đăng nhập để công việc hiện trên lịch cá nhân.
            </small>
          </section>
        )}
        <section>
          {filter}
          <p>
            {tasks.filter((t) => !t.done && t.ends < today).length} việc quá hạn
            · {tasks.filter((t) => t.done).length}/{tasks.length} đã hoàn thành
          </p>
          <div className="scroll">
            <div className="calendar3">
              {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((x) => (
                <b key={x}>{x}</b>
              ))}
              {Array.from({ length: offset + count }, (_, i) => {
                const n = i - offset + 1,
                  d = month + "-" + String(n).padStart(2, "0");
                return n < 1 ? (
                  <div key={i} />
                ) : (
                  <div key={i} className={today === d ? "today" : ""}>
                    {n}
                    {tasks
                      .filter((t) => t.starts <= d && t.ends >= d)
                      .map((t) => (
                        <a
                          key={t.id}
                          href={"#job-" + t.id}
                          className={
                            t.done ? "done" : t.ends < today ? "red" : ""
                          }
                        >
                          {t.title}
                        </a>
                      ))}
                  </div>
                );
              })}
            </div>
          </div>
          {grid(
            [
              "Công việc",
              "Dự án",
              "Người phụ trách",
              "Thời gian",
              "Trạng thái",
              "Cập nhật",
            ],
            tasks.map((t) => [
              <b id={"job-" + t.id}>{t.title}</b>,
              project(t.project),
              t.assignee,
              date(t.starts) + " – " + date(t.ends),
              t.done ? "Hoàn thành" : t.ends < today ? "Quá hạn" : "Đang mở",
              form(
                "toggle",
                hidden("done", String(!t.done)),
                t.done ? "Mở lại" : "Hoàn tất",
                t.id,
              ),
            ]),
          )}
        </section>
      </>
    );
  }
  if (tab === "invoices") {
    const inv = await read<Invoice>("invoices").catch(() => null);
    if (!inv) return error;
    const list = inv
      .filter((i) => i.day.startsWith(month))
      .sort((a, b) => b.day.localeCompare(a.day));
    return (
      <>
        <section>
          <h2>Ghi nhận hóa đơn</h2>
          {form(
            "invoice",
            <>
              {pick}
              <label>
                Loại
                <select name="direction">
                  <option>Đầu vào</option>
                  <option>Đầu ra</option>
                </select>
              </label>
              {field("number", "Ký hiệu và số")}
              {field("party", "Đối tác / MST")}
              {field("day", "Ngày hóa đơn", "date", today)}
              {field("net", "Trước thuế (đ)", "number")}
              {field("vat", "Tiền VAT (đ)", "number", 0)}
              <label>
                Link chứng từ HTTPS
                <input type="url" name="url" />
              </label>
            </>,
            "Lưu hóa đơn",
          )}
          <p>Sổ đối chiếu riêng. Hóa đơn không tự tạo phiếu thu hoặc chi.</p>
        </section>
        <section>
          {filter}
          <div className="flags">
            {["Đầu vào", "Đầu ra"].map((d) => (
              <b key={d}>
                VAT {d.toLowerCase()} ·{" "}
                {cash(
                  list.reduce((a, i) => a + (i.direction === d ? i.vat : 0), 0),
                )}
              </b>
            ))}
          </div>
          {grid(
            [
              "Ngày",
              "Loại",
              "Số",
              "Đối tác",
              "Dự án",
              "Trước thuế",
              "VAT",
              "Tổng",
              "Chứng từ",
            ],
            list.map((i) => [
              date(i.day),
              i.direction,
              i.number,
              i.party,
              project(i.project),
              cash(i.net),
              cash(i.vat),
              cash(i.net + i.vat),
              i.url?.startsWith("https://") ? (
                <a href={i.url} target="_blank" rel="noreferrer">
                  Mở ↗
                </a>
              ) : (
                "Thiếu"
              ),
            ]),
          )}
        </section>
      </>
    );
  }
  if (tab === "pay") {
    const shifts = es.filter((e) => e.kind === "shift");
    const ids = Array.from(new Set(shifts.map((e) => e.author)));
    return (
      <section>
        {filter}
        <h2>Tiền công đã duyệt · {cash(sum(shifts, "shift"))}</h2>
        <p>
          {shifts.filter((e) => !e.approved).length} ca chờ duyệt. Tiền công gồm
          giờ thường, tăng ca và phụ cấp theo ca.
        </p>
        {grid(
          [
            "Nhân sự",
            "Số ca duyệt",
            "Giờ thường",
            "Tăng ca",
            "Tiền giờ thường",
            "Tiền tăng ca",
            "Phụ cấp",
            "Tổng công",
          ],
          ids.map((id) => {
            const a = shifts.filter((e) => e.author === id && e.approved);
            const add = (fn: (e: Entry) => number) =>
              a.reduce((s, e) => s + fn(e), 0);
            return [
              shifts.find((e) => e.author === id)?.actor,
              a.length,
              +add((e) => e.qty).toFixed(3),
              +add((e) => e.overtime).toFixed(3),
              cash(Math.round(add((e) => e.rate * e.qty))),
              cash(Math.round(add((e) => e.ot_rate * e.overtime))),
              cash(add((e) => e.allowance)),
              cash(sum(a, "shift")),
            ];
          }),
        )}
      </section>
    );
  }
  if (tab === "report") {
    const cols = ["order", "change", "receipt", "expense", "stockout", "shift"];
    return (
      <section>
        {filter}
        <h2>Hoạt động tháng {month.split("-").reverse().join("/")}</h2>
        <div className="cards">
          {[
            ["Đơn và phụ lục", sum(es, "order", "change")],
            ["Đã thu", sum(es, "receipt")],
            ["Chi phí ghi nhận", sum(es, "expense", "shift", "stockout")],
            ["Giá trị nhập kho", sum(es, "stockin")],
          ].map(([k, n]) => (
            <a
              key={k}
              href={
                "?tab=" +
                {
                  "Đơn và phụ lục": "order",
                  "Đã thu": "receipt",
                  "Chi phí ghi nhận": "profit",
                  "Giá trị nhập kho": "stockin",
                }[String(k)]
              }
            >
              {k}
              <b>{cash(Number(n))}</b>
            </a>
          ))}
        </div>
        {grid(
          [
            "Dự án",
            "Đơn hàng",
            "Phụ lục",
            "Thu",
            "Chi trực tiếp",
            "Xuất kho",
            "Công duyệt",
          ],
          projects
            .filter((j) => es.some((e) => e.project === j.id))
            .map((j) => [
              j.title,
              ...cols.map((k) =>
                cash(
                  sum(
                    es.filter((e) => e.project === j.id),
                    k,
                  ),
                ),
              ),
            ]),
        )}
        <p>
          Phân kỳ theo ngày phiếu. Giá trị nhập kho theo dõi riêng để tránh cộng
          trùng giá vốn. Xem lãi lỗ lũy kế tại từng công trình.
        </p>
      </section>
    );
  }
  if (tab === "audit" && u.role === "senior") {
    const log = await read<Audit>("audit").catch(() => null);
    if (!log) return error;
    return (
      <section>
        {filter}
        {grid(
          [
            "Thời điểm",
            "Người thao tác",
            "Thao tác",
            "Dự án",
            "Trước",
            "Sau",
            "Lý do",
          ],
          log
            .filter((l) =>
              new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" })
                .format(new Date(l.created_at))
                .startsWith(month),
            )
            .sort((a, b) => b.created_at.localeCompare(a.created_at))
            .map((l) => [
              new Date(l.created_at).toLocaleString("vi-VN", {
                timeZone: "Asia/Ho_Chi_Minh",
              }),
              l.person,
              (
                { approve: "Duyệt công", edit: "Sửa", cancel: "Hủy" } as Record<
                  string,
                  string
                >
              )[l.operation],
              project(l.before_row.project),
              l.before_row.note + " · " + cash(l.before_row.amount),
              l.after_row.cancelled
                ? "Đã hủy"
                : l.after_row.note + " · " + cash(l.after_row.amount),
              l.reason,
            ]),
        )}
      </section>
    );
  }
  if (tab === "accounts" && u.owner) {
    const users: User[] = [];
    try {
      for (let page = 1; ; page++) {
        const res = await supabase(
          "/auth/v1/admin/users?page=" + page + "&per_page=100",
        );
        if (!res.ok) return error;
        const batch = (await res.json()).users as AuthUser[];
        for (const a of batch) {
          const user = crmUser(a);
          if (user) users.push(user);
        }
        if (batch.length < 100) break;
      }
    } catch {
      return error;
    }
    return (
      <section>
        <h2>Phân quyền tài khoản Color C</h2>
        <p>
          Thay đổi áp dụng cho mọi nơi dùng chung tài khoản. Chủ sở hữu được giữ
          quyền cấp cao.
        </p>
        {grid(
          ["Tên", "Email", "Vai trò"],
          users.map((a) => [
            a.name,
            a.email,
            a.owner
              ? "Chủ sở hữu"
              : form(
                  "role",
                  <select name="role" defaultValue={a.role}>
                    {crmRoles.map((r) => (
                      <option key={r} value={r}>
                        {crmRoleNames[r]}
                      </option>
                    ))}
                  </select>,
                  "Cập nhật",
                  a.id,
                ),
          ]),
        )}
      </section>
    );
  }
  return null;
}
