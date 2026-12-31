"use client";
import { Smart } from "./smart";
import { Field } from "./fields";

import { useState, useTransition } from "react";
import { currency, vietnamDay, dateLabel } from "./format";
import { type Quote, type Detail, quantity, amount, totals } from "./math";
import { save } from "./actions";
const blank = { name: "", w: 0, h: 0, n: 1, unit: "m²", price: 0 };
const empty: Detail = {
  customer: "",
  title: "",
  lines: [blank],
  discount: 0,
  percent: true,
  vat: 0,
  note: "",
};
const code = (id: number) => "BG-" + String(id).padStart(4, "0");
export default function Quotes({
  list,
  initial,
  selected,
  jobs,
  senior,
  create,
  pending,
}: {
  list: Quote[];
  initial?: string;
  selected?: number;
  jobs: { id: string; title: string; customer: string }[];
  senior: boolean;
  create: boolean;
  pending: boolean;
}) {
  const found = list.find((q) => q.id === selected),
    j = jobs.find((j) => j.id === initial);
  const [d, set] = useState(
      found?.data ||
        (create && j
          ? { ...empty, customer: j.customer, title: j.title }
          : empty),
    ),
    [job, link] = useState(found?.project_id || j?.id || ""),
    [error, warn] = useState(""),
    [busy, start] = useTransition(),
    [edit, editing] = useState(create),
    [id, view] = useState(found?.id || 0);
  const q = list.find((x) => x.id === id),
    { sub, off, tax, total } = totals(d);
  function run(target: string) {
    start(async () => {
      try {
        const msg = await save(d, job, id, target);
        warn(msg);
        if (!msg) location.assign("/arp?tab=quotes");
      } catch {
        warn("Mất kết nối. Kiểm tra danh sách trước khi thử lại.");
      }
    });
  }
  function open(x?: Quote, copy = false) {
    set(x?.data || empty);
    link(x?.project_id || "");
    view(copy ? 0 : x?.id || 0);
    editing(copy || !x);
    warn("");
  }
  const [search, query] = useState(""),
    [status, filter] = useState(pending ? "Chờ duyệt" : "");
  const items = list.filter(
    (x) =>
      (!status || x.state === status) &&
      [code(x.id), x.data.customer, x.data.title]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  function move(i: number, n: number) {
    const lines = d.lines.slice();
    const [l] = lines.splice(i, 1);
    lines.splice(i + n, 0, l);
    set({ ...d, lines });
  }
  if (!q && !edit)
    return (
      <section>
        <div className="bar">
          <h2>
            {status || "Báo giá"} · {items.length}
          </h2>
          <input
            type="search"
            value={search}
            placeholder="Mã, khách hàng, công trình"
            onChange={(e) => query(e.target.value)}
          />
          <select
            aria-label="Trạng thái"
            value={status}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">Mọi trạng thái</option>
            {["Nháp", "Chờ duyệt", "Đã duyệt", "Trả lại"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <button onClick={() => open()}>＋ Lập báo giá</button>
        </div>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Mã</th>
                <th>Công trình</th>
                <th>Ngày lập</th>
                <th>Trạng thái</th>
                <th>Thành tiền</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((x) => (
                <tr key={x.id}>
                  <td>{code(x.id)}</td>
                  <td>
                    {x.data.title}
                    <small>{x.data.customer}</small>
                  </td>
                  <td>{dateLabel(vietnamDay(new Date(x.created_at)))}</td>
                  <td>{x.state}</td>
                  <td>{currency(x.total)}</td>
                  <td>
                    <button onClick={() => open(x)}>Xem →</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!items.length && <p>Chưa có báo giá trong danh sách này.</p>}
      </section>
    );
  return (
    <section className={q ? "printable" : "editor"}>
      <div className="bar tools">
        <Smart href="?tab=quotes">← Danh sách</Smart>
        {q && (
          <>
            <b>{q.state}</b>
            {q.project_id && (
              <Smart href={"?tab=files&job=" + q.project_id}>
                Hồ sơ công trình ↗
              </Smart>
            )}
            <button onClick={() => open(q, true)}>Nhân bản</button>
            <button onClick={() => window.print()}>In / PDF</button>
          </>
        )}
        <fieldset disabled={busy}>
          {edit && <button onClick={() => run("Nháp")}>Lưu nháp</button>}
          {(edit || q?.state === "Nháp") && (
            <button onClick={() => run("Chờ duyệt")}>Gửi duyệt</button>
          )}
          {senior && q?.state === "Chờ duyệt" && (
            <>
              <button onClick={() => run("Trả lại")}>Trả lại</button>
              <button onClick={() => run("Đã duyệt")}>Duyệt</button>
            </>
          )}
        </fieldset>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="quote4">
        <img src="/media/logo.png" alt="Color C" width={78} height={78} />
        <div>
          <b>QUẢNG CÁO COLOR C</b>
          <h2>BÁO GIÁ {q ? code(id) : "MỚI"}</h2>
        </div>
      </div>
      {q ? (
        <>
          {q.state !== "Đã duyệt" && (
            <h3 className="red">BẢN NHÁP – CHƯA DUYỆT – KHÔNG GỬI KHÁCH</h3>
          )}
          <p>Ngày lập {dateLabel(vietnamDay(new Date(q.created_at)))}</p>
          <b>{d.customer}</b>
          <p>{d.title}</p>
        </>
      ) : (
        <div className="bar">
          <select
            value={job}
            onChange={(e) => {
              const j = jobs.find((x) => x.id === e.target.value);
              link(e.target.value);
              if (j) set({ ...d, customer: j.customer, title: j.title });
            }}
          >
            <option value="">Chưa gắn dự án</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title} · {j.customer}
              </option>
            ))}
          </select>
          {(["customer", "title"] as const).map((k) => (
            <input
              key={k}
              readOnly={!!job}
              placeholder={k === "title" ? "Công trình" : "Khách hàng"}
              value={d[k]}
              onChange={(e) => set({ ...d, [k]: e.target.value })}
            />
          ))}
        </div>
      )}
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                "Hạng mục",
                "Ngang mm",
                "Cao mm",
                "SL",
                "ĐVT",
                "Đơn giá",
                "Thành tiền",
                "",
              ].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {d.lines.map((l, i) => {
              const patch = (k: string, v: string | number) =>
                set({
                  ...d,
                  lines: d.lines.map((a, j) =>
                    j === i ? { ...a, [k]: v } : a,
                  ),
                });
              return (
                <tr key={i}>
                  {(["name", "w", "h", "n", "unit", "price"] as const).map(
                    (k) => (
                      <td key={k}>
                        {q ? (
                          k === "price" ? (
                            currency(l.price)
                          ) : (
                            l[k]
                          )
                        ) : k === "unit" ? (
                          <select
                            value={l.unit}
                            onChange={(e) => patch(k, e.target.value)}
                          >
                            {["m²", "m", "Cái", "Bộ", "Gói", "Chữ", "Tấm"].map(
                              (a) => (
                                <option key={a}>{a}</option>
                              ),
                            )}
                          </select>
                        ) : k === "name" ? (
                          <input
                            aria-label={k}
                            value={l.name}
                            onChange={(e) => patch(k, e.target.value)}
                          />
                        ) : (
                          <Field
                            type="number"
                            aria-label={k}
                            min="0"
                            step={k === "price" ? undefined : "any"}
                            value={l[k] || ""}
                            onValue={(v) => patch(k, v)}
                          />
                        )}
                      </td>
                    ),
                  )}
                  <td>
                    {currency(amount(l))}
                    <small>
                      {+quantity(l).toFixed(4)} {l.unit}
                    </small>
                  </td>
                  <td>
                    {edit && (
                      <div className="sort5">
                        <button
                          aria-label="Lên"
                          disabled={!i}
                          onClick={() => move(i, -1)}
                        >
                          ↑
                        </button>
                        <button
                          aria-label="Xuống"
                          disabled={i === d.lines.length - 1}
                          onClick={() => move(i, 1)}
                        >
                          ↓
                        </button>
                        <button
                          aria-label="Nhân dòng"
                          disabled={d.lines.length >= 150}
                          onClick={() =>
                            set({
                              ...d,
                              lines: [
                                ...d.lines.slice(0, i + 1),
                                { ...l },
                                ...d.lines.slice(i + 1),
                              ],
                            })
                          }
                        >
                          ＋
                        </button>
                        <button
                          aria-label="Xóa dòng"
                          disabled={d.lines.length === 1}
                          onClick={() =>
                            set({
                              ...d,
                              lines: d.lines.filter((_, j) => j !== i),
                            })
                          }
                        >
                          ×
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {edit && (
        <>
          <div className="bar">
            <button
              disabled={d.lines.length >= 150}
              onClick={() => set({ ...d, lines: [...d.lines, blank] })}
            >
              ＋ Hạng mục
            </button>
            Chiết khấu{" "}
            <Field
              type="number"
              min="0"
              step="any"
              value={d.discount}
              onValue={(v) => set({ ...d, discount: v })}
            />
            <select
              value={d.percent ? "%" : "đ"}
              onChange={(e) => set({ ...d, percent: e.target.value === "%" })}
            >
              <option>%</option>
              <option>đ</option>
            </select>{" "}
            VAT (%){" "}
            <Field
              type="number"
              min="0"
              step="any"
              value={d.vat}
              onValue={(v) => set({ ...d, vat: v })}
            />
          </div>
          <textarea
            placeholder="Tiến độ, điều khoản thanh toán, bảo hành…"
            value={d.note}
            onChange={(e) => set({ ...d, note: e.target.value })}
          />
        </>
      )}
      <div style={{ textAlign: "right" }}>
        Tiền hàng　{currency(sub)}
        <p>Chiết khấu　{currency(off)}</p>VAT ({d.vat}%)　{currency(tax)}
        <h2>Tổng cộng　{currency(total)}</h2>
      </div>
      {q && (
        <>
          <p style={{ whiteSpace: "pre-wrap" }}>{d.note}</p>
          <div className="sign5">
            <b>Khách hàng xác nhận</b>
            <b>Đại diện Color C</b>
          </div>
        </>
      )}
    </section>
  );
}
