"use client";
import { Smart } from "./smart";
import { useState, useEffect } from "react";
import Link from "next/link";
import type { Entry, Project } from "./store";
import { displayDate } from "./clock";
import { Export } from "./paper";
import { Field } from "./fields";
export default function Calendar({
  month,
  today,
  user,
  name,
  staff,
  entries,
  projects,
  rates,
  initialDay,
  initialEmployee,
}: {
  month: string;
  today: string;
  user: string;
  name: string;
  staff: boolean;
  entries: Entry[];
  projects: Project[];
  rates: { id: string; name: string }[];
  initialDay: string;
  initialEmployee: string;
}) {
  const all = entries.filter(
    (e) => e.kind === "shift" && (!staff || e.author === user),
  );
  const names = new Map(all.map((e) => [e.author, e.actor]));
  for (const r of rates) if (!staff || r.id === user) names.set(r.id, r.name);
  if (!names.has(user)) names.set(user, name);
  const [employee, setEmployee] = useState(
    staff ? user : names.has(initialEmployee) ? initialEmployee : "",
  );
  const es = all.filter(
    (e) => e.day.startsWith(month) && (!employee || e.author === employee),
  );
  const days = new Date(
    Date.UTC(+month.slice(0, 4), +month.slice(-2), 0),
  ).getUTCDate();
  const dateOf = (i: number) => month + "-" + String(i).padStart(2, "0");
  const [chosen, setChosen] = useState(
    initialDay?.startsWith(month + "-") &&
      +initialDay.slice(-2) > 0 &&
      +initialDay.slice(-2) <= days
      ? initialDay
      : today.startsWith(month)
        ? today
        : dateOf(1),
  );
  const offset = (new Date(dateOf(1) + "T00:00Z").getUTCDay() + 6) % 7;
  const url = (m: string, d: string, person: string) => {
    const params = new URLSearchParams();
    if (d) params.set("day", d);
    else if (m !== today.slice(0, 7)) params.set("month", m);
    if (person && !staff) params.set("employee", person);
    return "/arp/lich" + (params.size ? "?" + params : "");
  };
  const link = (m: string) => url(m, "", employee);
  useEffect(() => {
    const target = url(month, initialDay === chosen ? chosen : "", employee);
    if (
      location.pathname !== "/arp/lich" ||
      location.hash ||
      location.search.includes("employee=&") ||
      (location.search.includes("month=") && initialDay)
    )
      history.replaceState(null, "", target);
    if (initialDay)
      document.getElementById("day8")?.scrollIntoView({ block: "nearest" });
  }, []);
  const move = (n: number) => {
    const d = new Date(month + "-01T00:00Z");
    d.setUTCMonth(d.getUTCMonth() + n);
    return link(d.toISOString().slice(0, 7));
  };
  const fmt = (n: number) => +n.toFixed(3);
  const hours = (rows: Entry[], k: "qty" | "overtime") =>
    fmt(rows.reduce((s, e) => s + e[k], 0));
  const approved = es.filter((x) => x.approved);
  const selected = es.filter((e) => e.day === chosen);
  const project = (id: string) =>
    projects.find((j) => j.id === id)?.title || "—";
  const time = (e: Entry) =>
    e.clock_in && e.clock_out
      ? e.clock_in.slice(0, 5) + " – " + e.clock_out.slice(0, 5)
      : "Nhập giờ công";
  return (
    <>
      <div className="hero">
        <div>
          CHẤM CÔNG · {displayDate(month)}
          <h1>{employee ? names.get(employee) : "Tất cả nhân viên"}</h1>
          {new Set(approved.map((e) => e.day)).size} ngày có công duyệt ·{" "}
          {hours(approved, "qty")} giờ thường · {hours(approved, "overtime")}{" "}
          giờ tăng ca · {es.length - approved.length} ca chờ
        </div>
        <Smart href={"/arp?tab=times&month=" + month}>Bảng công tháng ↗</Smart>
      </div>
      <section>
        <div className="bar">
          <Link prefetch={false} aria-label="Tháng trước" href={move(-1)}>
            ←
          </Link>
          <form
            action="/arp/lich"
            onSubmit={(ev) => {
              const data = new FormData(ev.currentTarget);
              if (data.get("month") === month) {
                ev.preventDefault();
                const person = staff
                  ? user
                  : String(data.get("employee") || "");
                setEmployee(person);
                history.replaceState(null, "", url(month, chosen, person));
              } else if (!data.get("employee")) {
                const select = ev.currentTarget.querySelector("select");
                if (select) select.disabled = true;
              }
            }}
          >
            <Field
              key={month}
              name="month"
              type="month"
              defaultValue={month}
              required
            />
            {!staff && (
              <select name="employee" defaultValue={employee}>
                <option value="">Tất cả nhân viên</option>
                {Array.from(names).map(([id, n]) => (
                  <option key={id} value={id}>
                    {n}
                  </option>
                ))}
              </select>
            )}
            <button>Xem lịch</button>
          </form>
          <Link prefetch={false} aria-label="Tháng sau" href={move(1)}>
            →
          </Link>
          <Export
            filename={"Lich-cong-" + month + ".csv"}
            rows={[
              [
                "Ngày",
                "Nhân viên",
                "Dự án",
                "Giờ vào – ra",
                "Nghỉ (phút)",
                "Giờ thường",
                "Giờ tăng ca",
                "Trạng thái",
              ],
              ...es.map((e) => [
                displayDate(e.day),
                names.get(e.author) || e.actor,
                project(e.project),
                time(e),
                e.pause_minutes || 0,
                fmt(e.qty),
                fmt(e.overtime),
                e.approved ? "Đã duyệt" : "Chờ duyệt",
              ]),
            ]}
          />
        </div>
        <div className="cal8">
          {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((x) => (
            <b key={x}>{x}</b>
          ))}
          {Array.from({ length: days + offset }, (_, i) => {
            const n = i + 1 - offset;
            if (n < 1) return <div key={n} />;
            const d = dateOf(n),
              list = es.filter((e) => e.day === d),
              pending = list.some((e) => !e.approved);
            return (
              <Smart
                key={d}
                aria-label={displayDate(d)}
                className={
                  (d === chosen ? "sel8 " : "") +
                  (d === today ? "now8 " : "") +
                  (pending ? "wait8" : list.length ? "done8" : "")
                }
                href={url(month, d, employee)}
                aria-current={d === chosen ? "date" : undefined}
                onClick={(event) => {
                  if (
                    event.ctrlKey ||
                    event.metaKey ||
                    event.shiftKey ||
                    event.altKey
                  )
                    return;
                  event.preventDefault();
                  setChosen(d);
                  history.replaceState(null, "", url(month, d, employee));
                  requestAnimationFrame(() =>
                    document
                      .getElementById("day8")
                      ?.scrollIntoView({ block: "nearest" }),
                  );
                }}
              >
                <b>{n}</b>
                {list.length > 0 && (
                  <>
                    <span>
                      {hours(list, "qty")}h
                      {hours(list, "overtime") > 0
                        ? " + " + hours(list, "overtime") + "h"
                        : ""}
                    </span>
                    <small>
                      {list.length} ca · {pending ? "Chờ duyệt" : "Đã duyệt"}
                    </small>
                  </>
                )}
              </Smart>
            );
          })}
        </div>
        <small>
          Xanh là đã duyệt · Cam là còn ca chờ · Giờ thường + giờ tăng ca
        </small>
      </section>
      <section id="day8" aria-live="polite">
        <div className="bar">
          <h2>
            {displayDate(chosen)} · {selected.length} ca
          </h2>
          {chosen <= today && (!employee || employee === user) && (
            <Smart href={"/arp?tab=shift&day=" + chosen}>
              ＋ Chấm công của tôi
            </Smart>
          )}
          {!staff && (
            <Smart
              href={
                "/arp?tab=shift&day=" +
                chosen +
                (employee ? "&employee=" + employee : "")
              }
            >
              Xem ca trong ngày ↗
            </Smart>
          )}
        </div>
        {selected.map((e) => (
          <div key={e.id} className="line4">
            <div>
              <b>
                {names.get(e.author)} · {project(e.project)}
              </b>
              <small>
                {time(e)} · {fmt(e.qty)} giờ thường · {fmt(e.overtime)} giờ tăng
                ca
              </small>
              {e.note}
            </div>
            <span className={e.approved ? "signed5" : "wait5"}>
              {e.approved ? "Đã duyệt" : "Chờ duyệt"}
            </span>
          </div>
        ))}
      </section>
    </>
  );
}
