"use client";
import { Smart } from "./smart";
import { useRef, useState, type ReactNode } from "react";
import { currency } from "./format";
const paths: Record<string, string> = {
  settle:"M3 4h18v16H3zM7 12l3 3 7-7",
  files: "M7 3h13v15H7zM4 6H3v15h14v-1M10 8h7m-7 4h5",
  team: "M3 4h18v16H3zM11 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0M6 16q3-5 6 0m2-7h4m-4 4h4",
  times: "M3 5h18v16H3zM3 11h18M9 11v10M15 11v10M3 16h18M8 3v4m8-4v4",
  annual: "M3 21h18M5 17v-5m7 5V8m7 9V3M4 8l7-5",
  payable: "M3 6h18v14H3zM3 11h18m-6 4h3M5 3h14",
  search: "M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0M16 16l6 6",
  alerts: "M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0M12 1v2",
  docs: "M3 5h7l2 3h9v13H3zM8 13h8m-8 4h5",
  edit: "M3 17l13-13 4 4L7 21H3zM14 6l4 4",
  finance: "M3 4v16h18M7 16v-5m5 5V5m5 11V8",
  calendar: "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-14 5 3 3 6-5",
  production: "M3 21V4h4v9l7-5v5l7-5v13zM7 17h2m4 0h3",
  home: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  customer:
    "M15 21v-2a6 5 0 0 0-12 0v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 4q6 4 0 7m0 4q5 1 4 6",
  project: "M2 5h8l2 3h10v12H2zM2 11h20",
  quotes: "M5 3h10l4 4v14H5zM14 3v6h5M9 12h6m-6 4h4",
  order: "M2 4h3l3 12h11l3-9H6M9 20h1m8 0h1",
  sign: "M4 20h4L21 7l-4-4L4 16zM14 6l4 4M13 20h8",
  change: "M5 3h14v18H5zM9 12h6m-3-3v6",
  tasks: "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-14 5 3 3 6-5",
  debt: "M3 6h17v14H3zM3 6l14-4v4m4 5h-7v5h7z",
  receipt: "M5 4h14M12 7v14m-6-6 6 6 6-6",
  expense: "M5 20h14M12 17V3m-6 6 6-6 6 6",
  invoices: "M5 3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2zM9 9h6m-6 5h4",
  profit: "M3 19V4m0 15h18M6 14l5-5 4 3 6-7m-6 0h6v6",
  report: "M4 20V9h4v11zM10 20V3h4v17zM16 20V6h4v14z",
  item: "M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M8 5l9 5",
  stockin: "M3 14v6h18v-6M12 3v12m-5-5 5 5 5-5",
  stockout: "M3 14v6h18v-6M12 15V3m-5 5 5-5 5 5",
  supplier:
    "M2 17V5h12v12H8m6-9h4l4 5v4h-2M8 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0m12 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  shift: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l4 2",
  pay: "M2 5h20v14H2zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 12h.1m13 0h.1",
  audit: "M4 9a9 9 0 1 1 0 7M3 4v6h6m3-3v5l4 2",
  accounts: "M12 2l9 4v6q0 6-9 10Q3 18 3 12V6zM8 12l3 3 5-6",
  menu: "M3 5h18M3 12h18M3 19h18",
};
export function Icon({ name }: { name: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Brand() {
  return (
    <div className="mark4">
      <img src="/media/logo.png" width={56} height={56} alt="Color C" />
      <div>
        Color C <em>ARP</em>
        <small>Điều hành xưởng</small>
      </div>
    </div>
  );
}
export function Popup({
  label,
  children,
  nav = false,
}: {
  label: string;
  children: ReactNode;
  nav?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <div className={nav ? "nav4" : "popup4"}>
      <button
        type="button"
        aria-label={label}
        onClick={() => ref.current?.showModal()}
      >
        {nav ? <Icon name="menu" /> : "＋ " + label}
      </button>
      <dialog
        ref={ref}
        aria-label={label}
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close();
        }}
      >
        <div>
          <div className="bar">
            <h2>{label}</h2>
            <button
              type="button"
              aria-label="Đóng"
              onClick={() => ref.current?.close()}
            >
              ×
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </div>
  );
}
export function Chart({
  data,
}: {
  data: { month: string; received: number; cost: number }[];
}) {
  const [index, set] = useState(5);
  const max = Math.max(1, ...data.flatMap((x) => [x.received, x.cost]));
  const row = data[index];
  return (
    <section className="plot4">
      <div className="bar">
        <h2>Thu tiền & chi phí</h2>
        <Smart href={"?tab=report&month=" + row.month}>
          Báo cáo tháng {row.month.slice(5)} ↗
        </Smart>
      </div>
      <div className="legend4" aria-live="polite">
        <span>
          Đã thu <b>{currency(row.received)}</b>
        </span>
        <span>
          Chi phí <b>{currency(row.cost)}</b>
        </span>
      </div>
      <div className="graph4">
        {data.map((x, i) => (
          <button
            key={x.month}
            title={
              x.month +
              " · Thu " +
              currency(x.received) +
              " · Chi phí " +
              currency(x.cost)
            }
            aria-pressed={index === i}
            onFocus={() => set(i)}
            onMouseEnter={() => set(i)}
            onClick={() => set(i)}
          >
            <span>
              <i style={{ height: (100 * x.received) / max + "%" }} />
              <i style={{ height: (100 * x.cost) / max + "%" }} />
            </span>
            {x.month.slice(5)}/{x.month.slice(0, 4)}
          </button>
        ))}
      </div>
      <small>
        Chi phí gồm chi trực tiếp, giá vốn xuất kho và công đã duyệt.
      </small>
    </section>
  );
}
