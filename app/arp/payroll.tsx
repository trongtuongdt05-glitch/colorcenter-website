import { Smart } from "./smart";
import { Field, DayRate } from "./fields";
import { stamp, displayDate } from "./clock";
import type { ReactNode } from "react";
import { crmUser, type AuthUser } from "../../lib/crm-auth";
import { supabase } from "../../lib/supabase";
import { read, type Entry, type Contact } from "./store";
import {
  wages,
  breakdown,
  changeTitle,
  summary,
  kinds,
  type Rate,
  type Change,
  type Period,
  type Payment,
} from "./pay-model";
import { currency as cash, dateLabel as date } from "./format";
import { Export, Print } from "./paper";
import { payroll } from "./pay-actions";
type User = NonNullable<ReturnType<typeof crmUser>>;
function grid(cols: string[], rows: ReactNode[][]) {
  return rows.length ? (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {cols.map((s) => (
              <th key={s}>{s}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((x, j) => (
                <td key={j}>{x}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p>Chưa có dữ liệu cho kỳ này.</p>
  );
}
const hidden = (key: string, value: string) => (
  <input type="hidden" name={key} value={value} />
);
function field(k: string, title: string, v: string | number = "", num = false) {
  return (
    <label>
      {title}
      <Field
        required
        type={num ? "number" : "text"}
        min={num ? 0 : undefined}
        name={k}
        defaultValue={v}
      />
    </label>
  );
}
async function users() {
  const out: User[] = [];
  for (let page = 1; ; page++) {
    const r = await supabase(
      "/auth/v1/admin/users?page=" + page + "&per_page=100",
    );
    if (!r.ok) throw Error();
    const list = (await r.json()).users as AuthUser[];
    for (const a of list) {
      const user = crmUser(a);
      if (user) out.push(user);
    }
    if (list.length < 100) return out;
  }
}
export async function Payroll({
  tab,
  u,
  entries,
  contacts,
  month,
  today,
  p,
}: {
  tab: string;
  u: User;
  entries: Entry[];
  contacts: Contact[];
  month: string;
  today: string;
  p: Record<string, string>;
}) {
  const senior = u.role === "senior",
    staff = u.role === "staff",
    year = month.slice(0, 4),
    period = month.slice(5) + "/" + year;
  const start = month + "-01",
    count = new Date(Date.UTC(+year, +month.slice(5), 0)).getUTCDate(),
    end = month + "-" + count;
  const filter = (
    <form className="period tools">
      {hidden("tab", tab)}
      <Field
        name="month"
        key={month}
        type="month"
        defaultValue={month}
        required
      />
      <button>Xem kỳ</button>
    </form>
  );
  const day = (
    <label>
      Ngày
      <Field
        type="date"
        required
        name="day"
        min={start}
        max={end < today ? end : today}
        defaultValue={today.startsWith(month) ? today : start}
      />
    </label>
  );
  const form = (
    op: string,
    fields: ReactNode,
    btn: string,
    id: string = crypto.randomUUID(),
  ) => (
    <form className="entry" action={payroll}>
      {hidden("month", month)}
      {hidden("op", op)}
      {hidden("id", id)}
      {fields}
      <button>{btn}</button>
    </form>
  );
  const cancel = (x: Change, op: string, locked = false) =>
    x.voided ? (
      "Đã hủy · " + x.reason
    ) : senior && !locked ? (
      <details>
        <summary>Hủy</summary>
        {form(op, field("reason", "Lý do hủy"), "Xác nhận hủy", x.id)}
      </details>
    ) : (
      "Đã ghi"
    );
  const warning = (
    <section role="alert">
      Chưa đọc được dữ liệu V6. Kiểm tra kết nối, quyền và chạy
      supabase/arp-v6.sql.
    </section>
  );
  if (staff && !["pay", "times"].includes(tab)) return null;
  try {
    if (tab === "payable") {
      const payments = await read<Payment>("supplier_payments");
      const suppliers = contacts.filter((c) => c.kind === "supplier");
      const rows = suppliers
        .map((c) => {
          const imported = entries.reduce(
            (n, e) =>
              n + (e.kind === "stockin" && e.supplier === c.id ? e.amount : 0),
            0,
          );
          const paid = payments.reduce(
            (n, e) => n + (!e.voided && e.supplier === c.id ? e.amount : 0),
            0,
          );
          return { ...c, imported, paid, left: imported - paid };
        })
        .sort((a, b) => b.left - a.left);
      const cols = [
        "Nhà cung cấp",
        "Điện thoại",
        "Giá trị nhập",
        "Đã trả",
        "Còn phải trả",
      ];
      return (
        <>
          <div className="hero">
            <div>
              CÔNG NỢ NHÀ CUNG CẤP · LŨY KẾ
              <h1>{cash(rows.reduce((n, c) => n + c.left, 0))}</h1>
              {rows.filter((c) => c.left > 0).length} nhà cung cấp còn phải trả
            </div>
            <Export
              filename="ColorC-Cong-no-NCC.csv"
              rows={[
                cols,
                ...rows.map((c) => [
                  c.name,
                  c.phone,
                  c.imported,
                  c.paid,
                  c.left,
                ]),
              ]}
            />
          </div>
          <section>
            {grid(
              cols,
              rows.map((c) => [
                c.name,
                c.phone,
                cash(c.imported),
                cash(c.paid),
                <b className={c.left ? "late4" : ""}>{cash(c.left)}</b>,
              ]),
            )}
            <small>
              Chỉ tính hàng đã nhập kho trừ thanh toán được ghi ở đây. Kiểm tra
              các khoản đã trả trước V6 để tránh thanh toán lại.
            </small>
          </section>
          <section>
            <div className="bar">
              <h2>Thanh toán tháng {period}</h2>
              {filter}
            </div>
            {senior &&
              rows.some((c) => c.left > 0) &&
              form(
                "supplier",
                <>
                  <label>
                    Nhà cung cấp
                    <select name="supplier" defaultValue="" required>
                      <option disabled value="">
                        Chọn nhà cung cấp
                      </option>
                      {rows
                        .filter((c) => c.left > 0)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} · {cash(c.left)}
                          </option>
                        ))}
                    </select>
                  </label>
                  {day}
                  {field("amount", "Trả (đ)", "", true)}
                  {field("note", "Nội dung / mã giao dịch")}
                </>,
                "Ghi thanh toán",
              )}
            {grid(
              ["Ngày", "Nhà cung cấp", "Số tiền", "Nội dung", "Trạng thái"],
              payments
                .filter((x) => x.day.startsWith(month))
                .sort((a, b) => b.day.localeCompare(a.day))
                .map((x) => [
                  date(x.day),
                  suppliers.find((c) => c.id === x.supplier)?.name,
                  cash(x.amount),
                  x.note,
                  cancel(x, "voidSupplier"),
                ]),
            )}
          </section>
        </>
      );
    }
    if (tab === "annual") {
      const changes = await read<Change>(
        "pay_changes",
        "&day=gte." + year + "-01-01&day=lte." + year + "-12-31",
      );
      const rows = Array.from({ length: 12 }, (_, i) => {
        const m = year + "-" + String(i + 1).padStart(2, "0");
        return {
          m,
          v: summary(
            entries.filter((e) => e.day.startsWith(m)),
            changes.filter((c) => c.day.startsWith(m)),
          ),
        };
      });
      const total = summary(
        entries.filter((e) => e.day.startsWith(year + "-")),
        changes,
      );
      const cols = [
        "Tháng",
        "Đơn + phụ lục",
        "Đã thu",
        "Xuất kho",
        "Chi trực tiếp",
        "Công duyệt",
        "Thưởng + PC thêm",
        "Lãi tạm tính",
      ];
      const money = (v: number[]) =>
        v.map((n) => <span className={n < 0 ? "late4" : ""}>{cash(n)}</span>);
      return (
        <section>
          <div className="bar">
            <h2>Kết quả kinh doanh {year}</h2>
            {filter}
            <Export
              filename={"ColorC-" + year + ".csv"}
              rows={[
                cols,
                ...rows.map((r) => [displayDate(r.m), ...r.v]),
                ["Cả năm", ...total],
              ]}
            />
          </div>
          <div className="cards">
            {[0, 1, 4, 6].map((i) => (
              <Smart key={i} href={"?tab=report&month=" + month}>
                {cols[i + 1]} · {period}
                <b>{cash(rows[+month.slice(5) - 1].v[i])}</b>
              </Smart>
            ))}
          </div>
          {grid(cols, [
            ...rows.map(({ m, v }) => [
              <Smart href={"?tab=annual&month=" + m}>
                {m === month ? "● " : ""}
                {m.slice(5)}
              </Smart>,
              ...money(v),
            ]),
            [<b>Cả năm</b>, ...money(total)],
          ])}
          <p>
            Lãi tạm tính theo ngày ghi đơn và phụ lục (gồm VAT), trừ xuất kho,
            chi trực tiếp, công duyệt, thưởng và phụ cấp bổ sung. Khoản đã thu
            chỉ để đối chiếu. Không trừ lại tạm ứng, khấu trừ hoặc tiền trả nhà
            cung cấp. Chưa tách thuế và chi phí ngoài hệ thống.
          </p>
        </section>
      );
    }
    const [profiles, periodRows, changeRows] = await Promise.all([
      read<Rate>("staff_rates", staff ? "&id=eq." + u.id : ""),
      tab === "team" ? [] : read<Period>("pay_periods", "&period=eq." + start),
      tab === "team"
        ? []
        : read<Change>(
            "pay_changes",
            "&day=gte." +
              start +
              "&day=lte." +
              end +
              (staff ? "&employee=eq." + u.id : ""),
          ),
    ]);
    const rates = profiles.filter((r) => !staff || r.id === u.id);
    if (tab === "team" && senior) {
      const list = await users();
      return (
        <section>
          <h2>Hồ sơ nhân viên · {list.length}</h2>
          <p>
            Giờ thường = đơn giá ngày ÷ 8. Tăng ca = giờ thường × 1.5. Thay đổi
            chỉ áp dụng cho lần duyệt tiếp theo.
          </p>
          {list.map((a) => {
            const r = rates.find((x) => x.id === a.id);
            return (
              <details className="person6" key={a.id}>
                <summary>
                  {r?.name || a.name} · {a.email}　
                  {r
                    ? r.department + " · " + cash(r.rate * 8) + "/ngày"
                    : "Chưa đặt đơn giá"}
                </summary>
                {form(
                  "rate",
                  <>
                    {field("name", "Họ tên", r?.name || a.name)}
                    {field("department", "Bộ phận", r?.department)}
                    <DayRate initial={r ? r.rate * 8 : undefined} />
                    {field(
                      "allowance",
                      "Phụ cấp mỗi ca",
                      r?.allowance || 0,
                      true,
                    )}
                  </>,
                  "Lưu hồ sơ",
                  a.id,
                )}
              </details>
            );
          })}
        </section>
      );
    }
    const locked = !!periodRows.sort((a, b) => b.seq - a.seq)[0]?.locked;
    const changes = changeRows.filter((c) => !staff || c.employee === u.id);
    const shifts = entries.filter(
      (e) =>
        e.kind === "shift" &&
        e.day.startsWith(month) &&
        (!staff || u.id === e.author),
    );
    const pending = shifts.filter((e) => !e.approved).length;
    const ids = Array.from(
      new Set([
        ...shifts.map((e) => e.author),
        ...changes.filter((c) => !c.voided).map((c) => c.employee),
        ...(locked ? [] : rates.map((r) => r.id)),
      ]),
    );
    const people = ids.map((id) => {
      const es = shifts.filter((e) => e.author === id),
        cs = changes.filter((c) => c.employee === id),
        profile = rates.find((r) => r.id === id);
      return {
        id,
        name:
          (!locked && profile?.name) ||
          es[0]?.actor ||
          cs[0]?.employee_name ||
          id,
        es,
        cs,
        ...wages(es, cs),
        ...breakdown(cs),
      };
    });
    const top = (
      <div className="bar">
        <h2>
          {period} · {locked ? "Đã khóa" : "Đang mở"}
        </h2>
        {filter}
        <Smart
          href={
            "?tab=" + (tab === "times" ? "pay" : "times") + "&month=" + month
          }
        >
          {tab === "times" ? "Bảng lương" : "Bảng công"} ↗
        </Smart>
      </div>
    );
    if (tab === "times") {
      const days = Array.from({ length: count }, (_, i) =>
        String(i + 1).padStart(2, "0"),
      );
      const calendarUrl = (id: string) =>
        "/arp/lich?month=" + month + "&employee=" + encodeURIComponent(id);
      const labels = [
        "Nhân viên",
        "Ngày có công duyệt",
        "Công 8h",
        "Giờ thường duyệt",
        "Giờ tăng ca duyệt",
        "Ca chờ",
        "Tiền thường (đ)",
        "Tiền tăng ca (đ)",
        "Phụ cấp ca (đ)",
        "Tổng theo ca (đ)",
      ];
      const summary = people.map((a) => [
        a.name,
        new Set(a.es.filter((e) => e.approved).map((e) => e.day)).size,
        +(a.hours / 8).toFixed(3),
        a.hours,
        a.overtime,
        a.es.filter((e) => !e.approved).length,
        a.base,
        a.ot,
        a.allowance,
        a.base + a.ot + a.allowance,
      ]);
      const heads = ["Nhân viên", ...days, "Giờ duyệt", "Tăng ca duyệt"];
      const values = people.map((a) =>
        days.map((d) => {
          const es = a.es.filter((e) => e.day.endsWith("-" + d));
          const hours = es.reduce((s, e) => s + e.qty, 0),
            ot = es.reduce((s, e) => s + e.overtime, 0);
          return es.length
            ? String(+hours.toFixed(3)) +
                (ot ? " + " + +ot.toFixed(3) : "") +
                (es.some((e) => !e.approved) ? " *" : "")
            : "—";
        }),
      );
      return (
        <section className="time6">
          {top}
          <div className="bar">
            <h2>Đối chiếu công và lương theo ca</h2>
            <Export
              filename={"Doi-chieu-cong-" + month + ".csv"}
              rows={[labels, ...summary]}
            />
          </div>
          <p>
            Công 8h = giờ thường đã duyệt ÷ 8. Tổng theo ca chưa gồm thưởng, phụ
            cấp bổ sung, tạm ứng và khấu trừ.
          </p>
          {grid(
            labels,
            people.map((a, i) => [
              <Smart href={"?tab=pay&month=" + month + "&employee=" + a.id}>
                {a.name} ↗
              </Smart>,
              ...summary[i].slice(1, 5),
              <Smart
                className={summary[i][5] ? "wait5" : ""}
                href={calendarUrl(a.id)}
              >
                {summary[i][5]} ↗
              </Smart>,
              ...summary[i].slice(6).map((n) => cash(Number(n))),
            ]),
          )}
          <div className="bar">
            <h2>Chi tiết từng ngày</h2>
            <Smart href={"/arp/lich?month=" + month}>
              Xem lịch chấm công ↗
            </Smart>
          </div>
          <p>
            Giờ thường + giờ tăng ca. Dấu * là ngày có ca chờ duyệt. Tổng giờ
            chỉ gồm ca đã duyệt.
          </p>
          <Export
            filename={"Bang-cong-" + month + ".csv"}
            rows={[
              heads,
              ...people.map((a, i) => [
                a.name,
                ...values[i],
                a.hours,
                a.overtime,
              ]),
            ]}
          />
          {grid(
            heads,
            people.map((a, i) => [
              a.name,
              ...values[i].map((s, j) =>
                s === "—" ? (
                  s
                ) : (
                  <Smart
                    href={
                      "/arp/lich?day=" +
                      month +
                      "-" +
                      days[j] +
                      (staff ? "" : "&employee=" + encodeURIComponent(a.id))
                    }
                    title={a.es
                      .filter((e) => e.day.endsWith("-" + days[j]))
                      .map((e) => e.note)
                      .join(" • ")}
                    className={
                      s.includes("*") ? "wait5" : s === "—" ? "" : "signed5"
                    }
                  >
                    {s}
                  </Smart>
                ),
              ),
              a.hours,
              a.overtime,
            ]),
          )}
        </section>
      );
    }
    const a = people.find((x) => x.id === p.employee);
    if (a) {
      return (
        <section className="paper5">
          <div className="bar tools">
            <Smart href={"?tab=pay&month=" + month}>← Bảng lương</Smart>
            <Smart href={"/arp/lich?month=" + month + "&employee=" + a.id}>
              Lịch chấm công ↗
            </Smart>
            <Print />
          </div>
          <div className="quote4">
            <img src="/media/logo.png" width={78} height={78} alt="Color C" />
            <div>
              <b>QUẢNG CÁO COLOR C</b>
              <h2>PHIẾU LƯƠNG · {period}</h2>
            </div>
          </div>
          <h2>{a.name}</h2>
          <p>{locked ? "Kỳ đã khóa" : "TẠM TÍNH · Chưa khóa kỳ"}</p>
          {grid(
            ["Khoản tính", "Số tiền (đ)"],
            [
              ["Giờ thường · " + a.hours + " giờ", cash(a.base)],
              ["Tăng ca · " + a.overtime + " giờ", cash(a.ot)],
              ["Phụ cấp theo ca", cash(a.allowance)],
              ["Phụ cấp bổ sung", cash(a.extra)],
              ["Thưởng khác", cash(a.bonus - a.commission)],
              ["Hoa hồng dự án", cash(a.commission)],
              ["TNCN hoa hồng", cash(-a.pit || 0)],
              ["TNCN tiền lương", cash(-a.salaryPit || 0)],
              ["Trừ tạm ứng", cash(-a.advance || 0)],
              ["Khấu trừ khác", cash(a.pit + a.salaryPit - a.deduct || 0)],
            ],
          )}
          <h2>Còn thanh toán　{cash(a.net)}</h2>
          {a.cs.some((c) => !c.voided) &&
            grid(
              ["Ngày", "Khoản", "Ghi chú", "Giá trị"],
              a.cs
                .filter((c) => !c.voided)
                .map((c) => [
                  date(c.day),
                  changeTitle(c),
                  c.note,
                  cash(c.amount),
                ]),
            )}
          <div className="sign5">
            <b>Người lập</b>
            <b>Người nhận</b>
          </div>
        </section>
      );
    }
    const cols = [
      "Nhân viên",
      "Giờ",
      "TC",
      "Tiền giờ",
      "Tiền TC",
      "PC ca",
      "PC thêm",
      "Thưởng khác",
      "Hoa hồng",
      "TNCN hoa hồng",
      "TNCN tiền lương",
      "Tạm ứng",
      "Khấu trừ khác",
      "Còn trả",
    ];
    const data = people.map((a) => [
      a.base,
      a.ot,
      a.allowance,
      a.extra,
      a.bonus - a.commission,
      a.commission,
      a.pit,
      a.salaryPit,
      a.advance,
      a.deduct - a.pit - a.salaryPit,
      a.net,
    ]);
    return (
      <>
        <section>
          {top}
          <div className="bar">
            <h2>Còn trả · {cash(people.reduce((v, x) => v + x.net, 0))}</h2>
            <Export
              filename={"Luong-" + month + ".csv"}
              rows={[
                cols,
                ...people.map((x, i) => [
                  x.name,
                  x.hours,
                  x.overtime,
                  ...data[i],
                ]),
              ]}
            />
          </div>
          <p>{pending} ca chờ duyệt · Chọn tên nhân viên để in phiếu lương.</p>
          {grid(
            cols,
            people.map((x, i) => [
              <Smart href={"?tab=pay&month=" + month + "&employee=" + x.id}>
                {x.name} ↗
              </Smart>,
              x.hours,
              x.overtime,
              ...data[i].map((n) => cash(n)),
            ]),
          )}
        </section>
        <section>
          <h2>Điều chỉnh lương</h2>
          {senior && (
            <p>
              TNCN tiền lương nhập theo số kế toán xác nhận cho từng người mỗi
              tháng. Loại trừ số đã trừ trên hoa hồng. Nếu không khấu trừ, bỏ
              qua khoản này.
            </p>
          )}
          {senior && (
            <Smart href="/arp/quyet-toan">Phân bổ hoa hồng dự án ↗</Smart>
          )}
          {senior &&
            !locked &&
            (rates.length ? (
              form(
                "change",
                <>
                  <label>
                    Nhân viên
                    <select name="employee" defaultValue="" required>
                      <option disabled value="">
                        Chọn nhân viên
                      </option>
                      {rates.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} · {r.department}
                        </option>
                      ))}
                    </select>
                  </label>
                  {day}
                  <label>
                    Khoản
                    <select name="kind">
                      {Object.entries(kinds).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                  {field("amount", "Số tiền", "", true)}
                  {field("note", "Lý do")}
                </>,
                "Ghi nhận",
              )
            ) : (
              <Smart href="?tab=team">
                Cấu hình hồ sơ trước khi ghi điều chỉnh ↗
              </Smart>
            ))}
          {grid(
            ["Ngày", "Nhân viên", "Khoản", "Số tiền", "Lý do", "Trạng thái"],
            changes.map((x) => [
              date(x.day),
              x.employee_name,
              changeTitle(x),
              cash(x.amount),
              x.note,
              x.award_id ? (
                x.voided ? (
                  "Đã hủy"
                ) : senior ? (
                  <Smart href="/arp/quyet-toan">Theo đợt hoa hồng</Smart>
                ) : (
                  "Đã ghi"
                )
              ) : (
                cancel(x, "voidChange", locked)
              ),
            ]),
          )}
        </section>
        {senior && (
          <section>
            <h2>Quản lý kỳ lương</h2>
            {pending && !locked ? (
              <p>Duyệt hoặc hủy các ca còn chờ trước khi khóa.</p>
            ) : (
              form(
                "period",
                <>
                  {hidden("locked", locked ? "no" : "yes")}
                  {field("note", "Lý do")}
                  <label>
                    <input name="confirm" type="checkbox" required /> Xác nhận
                    kỳ {period}
                  </label>
                </>,
                locked ? "Mở lại kỳ" : "Khóa kỳ lương",
              )
            )}
            {periodRows.map((x) => (
              <p key={x.id}>
                {stamp(x.created_at)} · {x.actor} ·{" "}
                {x.locked ? "Khóa" : "Mở lại"} · {x.note}
              </p>
            ))}
          </section>
        )}
      </>
    );
  } catch {
    return warning;
  }
}
