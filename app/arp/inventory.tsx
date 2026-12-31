"use client";
import { useState } from "react";
import { fold } from "./nav";
import { Field } from "./fields";
import { Smart } from "./smart";
import { currency as money } from "./format";
import { Export } from "./paper";
import type { Item } from "./store";
type Stock = Item & { qty: number; value: number };
const fmt = (n: number) =>
  n.toLocaleString("en-US", { maximumFractionDigits: 3 });
export function Inventory({
  rows,
  focus,
  job,
  edit,
}: {
  rows: Stock[];
  focus?: string;
  job?: string;
  edit: boolean;
}) {
  const [q, search] = useState(""),
    [status, filter] = useState("");
  const visible = rows.filter(
    (i) =>
      (!focus || focus === i.id) &&
      fold(i.name + " " + i.unit).includes(fold(q.trim())) &&
      (!status ||
        (status === "low"
          ? i.qty <= i.minimum
          : status === "zero"
            ? i.qty === 0
            : i.qty > i.minimum)),
  );
  const headers = [
    "Vật tư và quy cách",
    "ĐVT",
    "Tồn",
    "Tối thiểu",
    "Đơn giá bình quân",
    "Giá trị tồn",
    "Trạng thái",
  ];
  const url = (t: string, id: string) =>
    "?tab=" +
    t +
    "&item=" +
    id +
    (job ? "&job=" + encodeURIComponent(job) : "");
  return (
    <div className="stock9">
      <div className="metrics9">
        <div>
          Số mã hiển thị<b>{visible.length}</b>
        </div>
        <div>
          Giá trị tồn<b>{money(visible.reduce((s, i) => s + i.value, 0))}</b>
        </div>
        <div className="warn9">
          Cần nhập<b>{visible.filter((i) => i.qty <= i.minimum).length}</b>
        </div>
        <div>
          Hết hàng<b>{visible.filter((i) => !i.qty).length}</b>
        </div>
      </div>
      <div className="bar">
        <input
          className="find9"
          type="search"
          placeholder="Tên, quy cách, đơn vị…"
          aria-label="Tìm vật tư"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Lọc tồn"
          value={status}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">Tất cả trạng thái</option>
          <option value="low">Cần nhập</option>
          <option value="zero">Hết hàng</option>
          <option value="ok">Trên mức tối thiểu</option>
        </select>
        <Export
          filename="Ton-kho.csv"
          rows={[
            headers,
            ...visible.map((i) => [
              i.name,
              i.unit,
              i.qty,
              i.minimum,
              i.qty ? Math.round(i.value / i.qty) : 0,
              i.value,
              i.qty === 0
                ? "Hết hàng"
                : i.qty <= i.minimum
                  ? "Cần nhập"
                  : "Đủ hàng",
            ]),
          ]}
        />
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {headers.map((h) => (
                <th key={h}>{h}</th>
              ))}
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((i) => (
              <tr key={i.id}>
                <td>
                  <b>{i.name}</b>
                  {edit && (
                    <small>
                      <Smart href={"?tab=edit&kind=item&id=" + i.id}>
                        Chỉnh sửa
                      </Smart>
                    </small>
                  )}
                </td>
                <td>{i.unit}</td>
                <td>{fmt(i.qty)}</td>
                <td>{fmt(i.minimum)}</td>
                <td>{i.qty ? money(Math.round(i.value / i.qty)) : "—"}</td>
                <td>{money(i.value)}</td>
                <td>
                  {i.qty <= i.minimum ? (
                    <b className="red">{i.qty ? "Cần nhập" : "Hết hàng"}</b>
                  ) : (
                    "Đủ hàng"
                  )}
                </td>
                <td>
                  <Smart href={url("stockin", i.id)}>Nhập</Smart>
                  {i.qty > 0 && (
                    <Smart href={url("stockout", i.id)}>Xuất</Smart>
                  )}
                  <Smart href={"?tab=item&focus=" + i.id + "#ledger9"}>
                    Thẻ kho
                  </Smart>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!visible.length && <p>Không có vật tư phù hợp.</p>}
    </div>
  );
}
export function StockFields({
  rows,
  initial,
  out,
}: {
  rows: Stock[];
  initial?: string;
  out: boolean;
}) {
  const [id, set] = useState(initial || ""),
    [qty, count] = useState(0),
    [amount, cost] = useState(0);
  const item = rows.find((i) => i.id === id),
    excess = !!item && out && qty > item.qty;
  return (
    <>
      <label>
        Vật tư
        <select
          name="item"
          required
          value={id}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">Chọn vật tư</option>
          {rows.map((i) => (
            <option key={i.id} value={i.id} disabled={out && i.qty <= 0}>
              {i.name} · {fmt(i.qty)} {i.unit}
            </option>
          ))}
        </select>
      </label>
      <label>
        Số lượng {item?.unit}
        <Field
          name="qty"
          type="number"
          step="0.001"
          min={0.001}
          required
          max={out ? item?.qty : undefined}
          onValue={count}
        />
      </label>
      {!out && (
        <label>
          Tổng tiền nhập (đ)
          <Field name="amount" type="number" min={1} required onValue={cost} />
        </label>
      )}
      {item && (
        <div className="hint9" aria-live="polite">
          Tồn hiện tại{" "}
          <b>
            {fmt(item.qty)} {item.unit}
          </b>{" "}
          ·{" "}
          {excess ? (
            <b className="red">
              Vượt tồn {fmt(qty - item.qty)} {item.unit}. Giảm số lượng hoặc
              nhập thêm.
            </b>
          ) : (
            <>
              Sau phiếu{" "}
              <b>
                {fmt(item.qty + (out ? -qty : qty))} {item.unit}
              </b>{" "}
              ·{" "}
              {out
                ? "Giá vốn dự kiến " +
                  money(
                    item.qty ? Math.round((qty * item.value) / item.qty) : 0,
                  )
                : "Đơn giá nhập " +
                  (qty ? money(Math.round(amount / qty)) : "—")}
            </>
          )}{" "}
          · <Smart href={"?tab=item&focus=" + id}>Thẻ kho ↗</Smart>
        </div>
      )}
    </>
  );
}
