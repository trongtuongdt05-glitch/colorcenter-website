"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { currency as money, dateLabel as date } from "./format";
import { stamp } from "./clock";
import { Smart } from "./smart";
import { Field } from "./fields";
import { fold } from "./nav";
import { Export } from "./paper";
import {
  margin,
  pct,
  split,
  type Award,
  type Margin,
  type Person,
} from "./margin";
import { awardAction } from "./award-action";
const hours = (n: number) =>
  n.toLocaleString("en-US", { maximumFractionDigits: 3 });
const roles: Record<string, string> = {
  lead: "Quản lý dự án",
  crew: "Thợ thi công",
  other: "Hỗ trợ",
};
const modes: Record<string, string> = {
  none: "Không trừ",
  percent: "Theo %",
  fixed: "Số tiền (đ)",
};
const route = (id: string) => "/arp/quyet-toan?job=" + id;
function Figure({
  label,
  n,
  accent = false,
}: {
  label: string;
  n: number;
  accent?: boolean;
}) {
  return (
    <div className={accent ? "accent10" : ""}>
      {label}
      <b className={n < 0 ? "neg10" : ""}>{money(n)}</b>
    </div>
  );
}
export function Ledger({ data, today }: { data: Margin[]; today: string }) {
  const [q, search] = useState(""),
    [filter, set] = useState("all");
  const rows = data
    .map((m) => ({ ...m, ...margin(m) }))
    .filter(
      (r) =>
        fold(r.title + " " + r.customer + " DA-" + r.code).includes(
          fold(q.trim()),
        ) &&
        (filter === "all" ||
          (filter === "loss" && r.after < 0) ||
          (filter === "late" && r.remaining > 0 && r.due < today) ||
          (filter === "wait" && r.pending > 0) ||
          (filter === "ready" && !r.pending && r.limit > 0)),
    )
    .sort((a, b) => b.code - a.code);
  const sum = (k: "sales" | "remaining" | "gross" | "after") =>
    rows.reduce((n, r) => n + r[k], 0);
  return (
    <div className="s10">
      <section>
        <div className="bar">
          <h2>Hiệu quả {rows.length} công trình</h2>
          <Export
            filename="Quyet-toan-du-an.csv"
            rows={[
              [
                "Dự án",
                "Khách hàng",
                "Hạn thu",
                "Giá trị",
                "Thực thu",
                "Còn thu",
                "Vật tư",
                "Chi trực tiếp",
                "Công duyệt",
                "Ca chờ",
                "Hoa hồng",
                "TNCN hoa hồng",
                "Lãi sau hoa hồng",
              ],
              ...rows.map((r) => [
                r.title,
                r.customer,
                date(r.due),
                r.sales,
                r.paid,
                r.remaining,
                r.material,
                r.direct,
                r.labor,
                r.pending,
                r.gross,
                r.tax,
                r.after,
              ]),
            ]}
          />
        </div>
        <div className="tiles10">
          <Figure label="Giá trị đơn và phụ lục" n={sum("sales")} />
          <Figure label="Còn thu" n={sum("remaining")} />
          <Figure label="Hoa hồng đã ghi" n={sum("gross")} />
          <Figure label="Lãi tạm tính sau hoa hồng" n={sum("after")} accent />
        </div>
        <div className="bar">
          <input
            type="search"
            placeholder="Tìm mã, dự án, khách hàng…"
            aria-label="Tìm dự án"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <select
            aria-label="Tình trạng"
            value={filter}
            onChange={(e) => set(e.target.value)}
          >
            {Object.entries({
              all: "Tất cả công trình",
              loss: "Đang lỗ",
              late: "Quá hạn thu",
              wait: "Chờ duyệt công",
              ready: "Còn nguồn chia",
            }).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Dự án",
                  "Đã thu",
                  "Còn thu",
                  "Giá vốn và chi",
                  "Hoa hồng",
                  "Lãi còn lại",
                  "Biên lãi",
                  "Kiểm tra",
                ].map((s) => (
                  <th key={s}>{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <Smart href={route(r.id)}>
                      DA-{r.code} · {r.title} ↗
                    </Smart>
                    <small>{r.customer}</small>
                  </td>
                  <td>{money(r.paid)}</td>
                  <td>
                    {money(r.remaining)}
                    <small
                      className={
                        r.remaining > 0 && r.due < today ? "neg10" : ""
                      }
                    >
                      {r.remaining > 0 ? date(r.due) : "Đã thu đủ"}
                    </small>
                  </td>
                  <td>{money(r.cost)}</td>
                  <td>{money(r.gross)}</td>
                  <td className={r.after < 0 ? "neg10" : "pos10"}>
                    {money(r.after)}
                  </td>
                  <td>{r.sales ? r.percent + "%" : "—"}</td>
                  <td>
                    <Smart href={route(r.id)}>
                      {r.pending
                        ? r.pending + " ca chờ"
                        : r.limit
                          ? "Chia hoa hồng"
                          : "Đối chiếu"}
                    </Smart>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && <p>Chưa có công trình phù hợp.</p>}
        <p>
          Tính lũy kế theo đơn gồm VAT và phụ lục. Chưa phân bổ chi phí chung,
          thuế doanh nghiệp hoặc khoản lương ngoài dự án.
        </p>
      </section>
    </div>
  );
}
type Line = {
  employee: string;
  duty: string;
  gross: number;
  method: string;
  input: number;
};
const blank = (employee = "", duty = "lead", gross = 0): Line => ({
  employee,
  duty,
  gross,
  method: "",
  input: 0,
});
export function Plan({
  m,
  team,
  awards,
  today,
  token,
}: {
  m: Margin;
  team: Person[];
  awards: Award[];
  today: string;
  token: string;
}) {
  const [rows, set] = useState<Line[]>([blank()]),
    [hold, reserve] = useState(0),
    [pool, rate] = useState(0),
    [lead, choose] = useState(""),
    [leadRate, share] = useState(0),
    [version, bump] = useState(0);
  const [msg, notice] = useState(""),
    [busy, start] = useTransition(),
    router = useRouter();
  const a = margin(m),
    basis = Math.max(0, a.limit - hold),
    crew = team.filter((t) => t.shifts && t.profile && t.id !== lead),
    pot = pct(basis, pool),
    manager = lead ? pct(pot, leadRate) : 0;
  function propose() {
    if (
      rows.some((l) => l.employee || l.gross) &&
      !confirm("Thay phương án đang nhập bằng đề xuất mới?")
    )
      return;
    const amounts = split(
      pot - manager,
      crew.map((c) => c.hours + c.ot),
    );
    const next = [
      ...(lead && manager ? [blank(lead, "lead", manager)] : []),
      ...crew
        .map((c, i) => blank(c.id, "crew", amounts[i]))
        .filter((l) => l.gross),
    ];
    set(next.length ? next : [blank()]);
    bump((v) => v + 1);
  }
  const update = (i: number, v: Partial<Line>) =>
    set((prev) => prev.map((x, j) => (i === j ? { ...x, ...v } : x)));
  const taxes = rows.map((r) =>
    r.method === "percent"
      ? pct(r.gross, r.input)
      : r.method === "fixed"
        ? r.input
        : 0,
  );
  const gross = rows.reduce((n, r) => n + r.gross, 0),
    tax = taxes.reduce((n, v) => n + v, 0);
  const reason =
    !Number.isSafeInteger(hold) || hold < 0
      ? "Kiểm tra tiền giữ lại."
      : m.pending
        ? "Cần duyệt hoặc hủy các ca còn chờ."
        : !basis
          ? "Chưa còn nguồn để chia."
          : gross > basis
            ? "Vượt nguồn chia."
            : rows.some(
                  (r, i) =>
                    !r.employee ||
                    !r.method ||
                    !Number.isSafeInteger(r.gross) ||
                    r.gross <= 0 ||
                    taxes[i] > r.gross ||
                    (r.method === "percent" &&
                      (r.input > 100 ||
                        Number(r.input.toFixed(2)) !== r.input)),
                )
              ? "Chọn nhân viên, tiền và cách khấu trừ cho từng dòng."
              : new Set(rows.map((r) => r.employee)).size !== rows.length
                ? "Mỗi người chỉ nhận một dòng trong một đợt."
                : "";
  const batches = Array.from(new Set(awards.map((x) => x.batch)));
  function submit(data: object) {
    start(async () => {
      try {
        const error = await awardAction(data);
        notice(error || "Đã cập nhật. Kiểm tra lịch sử và bảng lương.");
        if (!error) router.refresh();
      } catch {
        notice("Mất kết nối. Kiểm tra lịch sử trước khi gửi lại.");
      }
    });
  }
  return (
    <div className="s10">
      <section>
        <div className="bar">
          <Smart href="/arp/quyet-toan">← Tất cả dự án</Smart>
          <Smart href={"/arp/du-an?detail=" + m.id}>Hồ sơ dự án ↗</Smart>
          <Smart href={"/arp/thu-tien?job=" + m.id}>Ghi thu</Smart>
          <Smart href={"/arp/chi-phi?job=" + m.id}>Ghi chi</Smart>
          <Smart href={"/arp/xuat-kho?job=" + m.id}>Xuất kho</Smart>
        </div>
        <h2>
          DA-{m.code} · {m.title}
        </h2>
        <p>
          {m.customer} · Hạn thu {date(m.due)} · Còn thu {money(a.remaining)}
        </p>
        <div className="tiles10">
          <Figure label="Giá trị gồm VAT" n={m.sales} />
          <Figure label="Thực thu" n={m.paid} />
          <Figure label="Lãi trước hoa hồng" n={a.before} />
          <Figure label="Lãi sau hoa hồng đã ghi" n={a.after} accent />
        </div>
        <div className="tiles10">
          <Figure label="Vật tư xuất kho" n={m.material} />
          <Figure label="Chi trực tiếp" n={m.direct} />
          <Figure label="Tiền công đã duyệt" n={m.labor} />
          <Figure label="Hoa hồng đã ghi" n={m.gross} />
        </div>
        <small>
          Lãi quản trị tạm tính. Chi phí chung và các khoản thuế chưa phân bổ có
          thể làm giảm phần còn lại.
        </small>
      </section>
      <section>
        <div className="bar">
          <h2>Công thợ theo dự án</h2>
          <Smart href={"/arp/cham-cong?job=" + m.id}>Chấm công</Smart>
          <Smart href={"/arp/cham-cong?pending=1&job=" + m.id}>
            {m.pending} ca chờ duyệt ↗
          </Smart>
        </div>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Nhân viên",
                  "Ca duyệt",
                  "Giờ thường",
                  "Tăng ca",
                  "Chi phí công",
                  "Ca chờ",
                ].map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {team
                .filter((t) => t.shifts || t.pending)
                .map((t) => (
                  <tr key={t.id}>
                    <td>
                      <Smart
                        href={
                          "/arp/cham-cong?job=" + m.id + "&employee=" + t.id
                        }
                      >
                        {t.name}
                      </Smart>
                      {!t.profile && (
                        <Smart href="/arp/nhan-vien"> · Thêm hồ sơ</Smart>
                      )}
                    </td>
                    <td>{t.shifts}</td>
                    <td>{hours(t.hours)}</td>
                    <td>{hours(t.ot)}</td>
                    <td>{money(t.cost)}</td>
                    <td>{t.pending}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <div className="bar">
          <h2>Phương án hoa hồng</h2>
          <Smart href="/arp/nhan-vien">Hồ sơ nhân viên ↗</Smart>
        </div>
        <p>
          Nguồn chia lấy số nhỏ hơn giữa thực thu và giá trị đơn, trừ chi phí dự
          án, hoa hồng đã ghi và tiền giữ lại đợt này.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (reason || busy) return;
            const f = new FormData(e.currentTarget);
            if (
              confirm(
                "Ghi " +
                  money(gross) +
                  " hoa hồng và " +
                  money(tax) +
                  " TNCN vào bảng lương?",
              )
            )
              submit({
                op: "post",
                project: m.id,
                batch: token,
                day: f.get("day"),
                basis,
                reserve: hold,
                note: f.get("note"),
                rows,
              });
          }}
        >
          <div className="controls10">
            <label>
              Giữ lại (đ)
              <Field type="number" min={0} defaultValue={0} onValue={reserve} />
            </label>
            <label>
              Quỹ đề xuất (%)
              <Field
                type="number"
                min={0}
                max={100}
                step="0.01"
                defaultValue={0}
                onValue={rate}
              />
            </label>
            <label>
              Quản lý dự án
              <select value={lead} onChange={(e) => choose(e.target.value)}>
                <option value="">Chỉ chia cho thợ</option>
                {team
                  .filter((t) => t.profile)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Quản lý hưởng (% quỹ)
              <Field
                type="number"
                min={0}
                max={100}
                disabled={!lead}
                step="0.01"
                defaultValue={0}
                onValue={share}
              />
            </label>
          </div>
          <div className="bar">
            <b>
              Nguồn chia {money(basis)} · Quỹ đề xuất {money(pot)}
            </b>
            <button
              type="button"
              disabled={
                !pot || !!m.pending || (!crew.length && manager !== pot) || busy
              }
              onClick={propose}
            >
              Chia theo giờ duyệt
            </button>
          </div>
          <small>
            Phần còn lại chia theo tổng giờ thường và tăng ca đã duyệt của thợ
            có hồ sơ, loại trừ quản lý đã chọn. Bấm lại để tính lại khi đổi tỷ
            lệ. Có thể nhập tay trong giới hạn nguồn chia.
          </small>
          {rows.map((r, i) => (
            <div className="line10" key={version + "-" + i}>
              <label>
                Nhân viên
                <select
                  value={r.employee}
                  required
                  onChange={(e) => {
                    update(i, {
                      employee: e.target.value,
                      method: "",
                      input: 0,
                    });
                  }}
                >
                  <option value="">Chọn người nhận</option>
                  {team
                    .filter((t) => t.profile && (r.duty !== "crew" || t.shifts))
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Vai trò
                <select
                  value={r.duty}
                  onChange={(e) =>
                    update(i, {
                      duty: e.target.value,
                      employee: "",
                      method: "",
                      input: 0,
                    })
                  }
                >
                  {Object.entries(roles).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Hoa hồng (đ)
                <Field
                  type="number"
                  required
                  min={1}
                  defaultValue={r.gross || ""}
                  onValue={(gross) => update(i, { gross })}
                />
              </label>
              <label>
                TNCN
                <select
                  required
                  value={r.method}
                  onChange={(e) =>
                    update(i, { method: e.target.value, input: 0 })
                  }
                >
                  <option value="">Chọn cách trừ</option>
                  {Object.entries(modes).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              {r.method && r.method !== "none" && (
                <label>
                  {r.method === "percent" ? "Tỷ lệ (%)" : "Khấu trừ (đ)"}
                  <Field
                    key={r.method}
                    type="number"
                    min={0}
                    max={r.method === "percent" ? 100 : r.gross}
                    step={r.method === "percent" ? "0.01" : undefined}
                    required
                    defaultValue={r.input}
                    onValue={(input) => update(i, { input })}
                  />
                </label>
              )}
              <div>
                <small>Trừ {money(taxes[i])}</small>
                <b>Nhận {money(r.gross - taxes[i])}</b>
              </div>
              <button
                type="button"
                className="remove10"
                onClick={() => {
                  set(
                    rows.length === 1
                      ? [blank()]
                      : rows.filter((_, j) => j !== i),
                  );
                  bump((x) => x + 1);
                }}
              >
                Bỏ
              </button>
            </div>
          ))}
          <button
            type="button"
            disabled={rows.length >= 100}
            onClick={() => set([...rows, blank("", "other")])}
          >
            ＋ Người nhận
          </button>
          <div className="tiles10">
            <Figure label="Tổng hoa hồng" n={gross} />
            <Figure label="TNCN khấu trừ" n={tax} />
            <Figure label="Nhân viên thực nhận" n={gross - tax} />
            <Figure label="Lãi sau đợt này" n={a.after - gross} accent />
          </div>
          <div className="controls10">
            <label>
              Ngày ghi lương
              <Field
                type="date"
                name="day"
                max={today}
                required
                defaultValue={today}
              />
            </label>
            <label>
              Diễn giải
              <input
                name="note"
                maxLength={240}
                required
                placeholder="Đợt nghiệm thu…"
              />
            </label>
          </div>
          <p>
            Chỉ khấu trừ trên khoản hoa hồng theo thông tin kế toán xác nhận.
            Tiền giữ lại chỉ áp dụng lần tính này. Ghi vào lương không chuyển
            tiền.
          </p>
          {reason && <p className="neg10">{reason}</p>}
          <button disabled={!!reason || busy}>
            {busy ? "Đang ghi…" : "Xác nhận ghi vào lương"}
          </button>
        </form>
        {msg && <p role="status">{msg}</p>}
      </section>
      <section>
        <div className="bar">
          <h2>Lịch sử phân bổ</h2>
          <Export
            filename={"Hoa-hong-DA-" + m.code + ".csv"}
            rows={[
              [
                "Ngày",
                "Nhân viên",
                "Vai trò",
                "Hoa hồng",
                "TNCN",
                "Thực nhận",
                "Ghi chú",
                "Trạng thái",
              ],
              ...awards.map((x) => [
                date(x.day),
                x.employee_name,
                roles[x.duty],
                x.gross,
                x.tax,
                x.gross - x.tax,
                x.note,
                x.voided ? "Đã hủy" : "Ghi lương",
              ]),
            ]}
          />
        </div>
        {!batches.length && <p>Chưa ghi hoa hồng.</p>}
        {batches.map((b) => {
          const list = awards.filter((x) => x.batch === b),
            x = list[0];
          return (
            <div key={b} className="batch10">
              <div className="bar">
                <b>
                  {date(x.day)} · {x.note}
                </b>
                <Smart href={"/arp/luong?month=" + x.day.slice(0, 7)}>
                  Bảng lương ↗
                </Smart>
              </div>
              <small>
                Ghi {stamp(x.created_at)} · Giữ lại {money(x.reserve)} · Nguồn
                chia {money(x.basis)}
              </small>
              {list.map((y) => (
                <p key={y.id}>
                  {y.employee_name} · {roles[y.duty]} · {money(y.gross)} · TNCN{" "}
                  {money(y.tax)} · Nhận {money(y.gross - y.tax)}
                </p>
              ))}
              {x.voided ? (
                <b className="neg10">Đã hủy · {x.reason}</b>
              ) : (
                <button
                  className="remove10"
                  disabled={busy}
                  onClick={() => {
                    const note = prompt(
                      "Lý do hủy toàn bộ đợt và các dòng lương liên kết?",
                    )?.trim();
                    if (note)
                      submit({ op: "void", project: m.id, batch: b, note });
                  }}
                >
                  Hủy đợt
                </button>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
