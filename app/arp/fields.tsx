"use client";
import { useState, useRef, useEffect, type InputHTMLAttributes } from "react";
import { rates, parseDate, displayDate, grouped, clockHours } from "./clock";
import { currency } from "./format";
type Props = InputHTMLAttributes<HTMLInputElement> & {
  onValue?: (n: number) => void;
};
export function Field(props: Props) {
  if (props.type === "number") return <NumberBox {...props} />;
  if (props.type === "month" || props.type === "date")
    return <DateBox {...props} />;
  const { onValue, ...rest } = props;
  return <input {...rest} />;
}
function NumberBox({
  type,
  name,
  value,
  defaultValue,
  onValue,
  min,
  max,
  step,
  required,
  ...rest
}: Props) {
  const [raw, set] = useState(String(value ?? defaultValue ?? "")),
    input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (value !== undefined && Number(value) !== Number(raw))
      set(String(value));
  }, [value]);
  const invalid =
    raw === "-" ||
    raw === "." ||
    raw === "-." ||
    (!!raw &&
      (!Number.isFinite(+raw) ||
        (min !== undefined && +raw < +min) ||
        (max !== undefined && +raw > +max) ||
        (step === undefined && !Number.isInteger(+raw))));
  useEffect(() => {
    input.current?.setCustomValidity(
      invalid ? "Kiểm tra lại giá trị nhập." : "",
    );
  }, [invalid]);
  return (
    <>
      <input
        {...rest}
        ref={input}
        type="text"
        required={required}
        className="number8"
        inputMode={min === undefined ? "text" : "decimal"}
        value={grouped(raw)}
        onChange={(e) => {
          const el = e.currentTarget,
            n = el.value.replaceAll(",", "").trim();
          if (
            !/^-?\d*(\.\d*)?$/.test(n) ||
            (min !== undefined && +min >= 0 && n.startsWith("-"))
          )
            return;
          const left = el.value
            .slice(0, el.selectionStart ?? 0)
            .replaceAll(",", "").length;
          set(n);
          if (Number.isFinite(+n)) onValue?.(+n);
          const formatted = grouped(n);
          let pos = 0,
            i = 0;
          while (pos < formatted.length && i < left) {
            if (formatted[pos++] !== ",") i++;
          }
          requestAnimationFrame(() => {
            if (document.activeElement === el && el.value === formatted)
              el.setSelectionRange(pos, pos);
          });
        }}
      />
      {name && <input type="hidden" name={name} value={raw} />}
    </>
  );
}
function DateBox({ type, name, min, max, defaultValue, required }: Props) {
  const month = type === "month",
    pattern = month ? "MM/YYYY" : "DD/MM/YYYY";
  const [raw, set] = useState(displayDate(String(defaultValue || "")));
  useEffect(() => set(displayDate(String(defaultValue || ""))), [defaultValue]);
  const iso = parseDate(raw, month),
    ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ref.current?.setCustomValidity(
      raw && (!iso || (min && iso < String(min)) || (max && iso > String(max)))
        ? "Kiểm tra ngày theo " + pattern
        : "",
    );
  }, [raw, min, max, iso, pattern]);
  return (
    <span className="date8">
      <input
        ref={ref}
        type="text"
        inputMode="numeric"
        value={raw}
        required={required}
        placeholder={pattern}
        onChange={(e) => {
          const v = e.target.value.replace(/\D/g, "").slice(0, month ? 6 : 8);
          set(
            [
              v.slice(0, 2),
              ...(month ? [] : [v.slice(2, 4)]),
              v.slice(month ? 2 : 4),
            ]
              .filter(Boolean)
              .join("/"),
          );
        }}
      />
      <span aria-hidden>▦</span>
      <input
        type={type}
        aria-label={month ? "Chọn tháng" : "Chọn ngày"}
        value={iso}
        min={min}
        max={max}
        onClick={(e) => {
          try {
            e.currentTarget.showPicker();
          } catch {}
        }}
        onChange={(e) => set(displayDate(e.target.value))}
      />
      <input type="hidden" name={name} value={iso} />
    </span>
  );
}
export function DayRate({
  initial,
  qty = 0,
  ot = 0,
}: {
  initial?: number;
  qty?: number;
  ot?: number;
}) {
  const [day, set] = useState(initial || 0);
  const r = rates(day);
  const fmt = (n: number) =>
    n.toLocaleString("en-US", { maximumFractionDigits: 4 }) + " đ";
  return (
    <div className="rate8">
      <label>
        Đơn giá ngày công (đ)
        <Field
          type="number"
          name="day_rate"
          required
          min={1}
          max={1e12}
          defaultValue={initial}
          onValue={set}
        />
      </label>
      <div>
        Giờ thường · {fmt(r.rate)}
        <br />
        Tăng ca ×1.5 · {fmt(r.ot_rate)}
        {qty + ot > 0 && (
          <>
            <br />
            Trước phụ cấp ·{" "}
            {currency(Math.round(qty * r.rate + ot * r.ot_rate))}
          </>
        )}
      </div>
    </div>
  );
}
export function ClockFields() {
  const [preset, setPreset] = useState(0);
  const [mode, toggle] = useState("clock"),
    [a, A] = useState("08:00"),
    [b, B] = useState("17:00"),
    [rest, R] = useState(60),
    [ot, O] = useState(0);
  const h = clockHours(a, b, rest, ot);
  return (
    <>
      <label>
        Cách chấm
        <select
          name="mode"
          value={mode}
          onChange={(e) => toggle(e.target.value)}
        >
          <option value="clock">Giờ vào / ra</option>
          <option value="hours">Tổng số giờ</option>
        </select>
      </label>
      {mode === "clock" && (
        <div className="bar">
          <button
            type="button"
            onClick={() => {
              A("08:00");
              B("17:00");
              R(60);
              O(0);
              setPreset((v) => v + 1);
            }}
          >
            Cả ngày · 8h
          </button>
          <button
            type="button"
            onClick={() => {
              A("08:00");
              B("12:00");
              R(0);
              O(0);
              setPreset((v) => v + 1);
            }}
          >
            Sáng · 4h
          </button>
          <button
            type="button"
            onClick={() => {
              A("13:00");
              B("17:00");
              R(0);
              O(0);
              setPreset((v) => v + 1);
            }}
          >
            Chiều · 4h
          </button>
        </div>
      )}
      {mode === "clock" ? (
        <>
          <label>
            Giờ vào
            <input
              name="start"
              pattern="([01][0-9]|2[0-3]):[0-5][0-9]"
              required
              value={a}
              placeholder="HH:mm"
              onChange={(e) => A(e.target.value)}
            />
          </label>
          <label>
            Giờ ra
            <input
              name="end"
              pattern="([01][0-9]|2[0-3]):[0-5][0-9]"
              required
              value={b}
              placeholder="HH:mm"
              onChange={(e) => B(e.target.value)}
            />
          </label>
          <label>
            Nghỉ (phút)
            <Field
              type="number"
              required
              name="pause"
              min={0}
              key={preset}
              defaultValue={rest}
              onValue={R}
            />
          </label>
          <label>
            Trong đó tăng ca (phút)
            <Field
              type="number"
              required
              name="ot_minutes"
              min={0}
              key={preset}
              defaultValue={ot}
              onValue={O}
            />
          </label>
          <div className="rate8" aria-live="polite">
            {h ? (
              <>
                Thường {+h.qty.toFixed(3)} giờ · Tăng ca{" "}
                {+h.overtime.toFixed(3)} giờ
                <small>
                  Ghi tăng ca trong khoảng vào – ra, không gồm giờ nghỉ.
                </small>
              </>
            ) : (
              "Kiểm tra giờ trong cùng ngày và số phút."
            )}
          </div>
        </>
      ) : (
        <>
          <label>
            Giờ thường
            <Field
              name="qty"
              type="number"
              required
              min={0}
              max={24}
              step="0.001"
            />
          </label>
          <label>
            Giờ tăng ca
            <Field
              name="overtime"
              type="number"
              min={0}
              max={24}
              step="0.001"
              defaultValue={0}
            />
          </label>
        </>
      )}
    </>
  );
}
