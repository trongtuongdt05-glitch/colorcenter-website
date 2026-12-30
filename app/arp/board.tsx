import { read, type Entry, type Project } from "./store";
import type { Rate } from "./pay-model";
import { Field } from "./fields";
import { displayDate, stamp } from "./clock";
import { manage } from "./manage";
import { Export } from "./paper";
type Stage = {
  project: string;
  stage: string;
  owner_name: string;
  note: string;
  due: string;
  actor: string;
  created_at: string;
};
export async function Board({
  tab,
  projects,
  entries,
  p,
  today,
  month,
  staff,
  user,
  name,
}: {
  tab: string;
  projects: Project[];
  entries: Entry[];
  p: Record<string, string>;
  today: string;
  month: string;
  staff: boolean;
  user: string;
  name: string;
}) {
  const missing = (
    <section role="alert">
      Kiểm tra kết nối và chạy supabase/arp-v8.sql.
    </section>
  );
  if (tab === "production" && !staff) {
    const log = await read<Stage>("stages").catch(() => null);
    if (!log) return missing;
    const stages = [
      "Chưa triển khai",
      "Thiết kế",
      "Gia công",
      "Chờ lắp đặt",
      "Thi công",
      "Nghiệm thu",
      "Hoàn thành",
    ];
    log.sort((a, b) => b.created_at.localeCompare(a.created_at));
    const jobs = projects.map((j) => ({
      ...j,
      last: log.find((x) => x.project === j.id),
    }));
    const focus = jobs.find((x) => x.id === p.job);
    return (
      <>
        <section>
          <div className="bar">
            <h2>Tiến độ · {jobs.length} công trình</h2>
            <Export
              filename="Tien-do.csv"
              rows={[
                ["Công trình", "Giai đoạn", "Phụ trách", "Hạn", "Ghi chú"],
                ...jobs.map((j) => [
                  j.title,
                  j.last?.stage || stages[0],
                  j.last?.owner_name || "",
                  displayDate(j.last?.due || ""),
                  j.last?.note || "",
                ]),
              ]}
            />
          </div>
          <div className="kan8">
            {stages.map((s) => {
              const list = jobs.filter(
                (j) => (j.last?.stage || stages[0]) === s,
              );
              return (
                <div key={s}>
                  <b>
                    {s} · {list.length}
                  </b>
                  {list.map((j) => (
                    <a
                      key={j.id}
                      href={"?tab=production&job=" + j.id + "#stage8"}
                    >
                      {j.title}
                      <small>{j.last?.owner_name}</small>
                      {j.last && (
                        <small
                          className={
                            j.last.due < today && s !== "Hoàn thành"
                              ? "late4"
                              : ""
                          }
                        >
                          {displayDate(j.last.due)}
                        </small>
                      )}
                    </a>
                  ))}
                </div>
              );
            })}
          </div>
        </section>
        <section id="stage8">
          <h2>Cập nhật tiến độ</h2>
          <form className="entry" action={manage} key={focus?.id}>
            <input type="hidden" name="id" value={crypto.randomUUID()} />
            <input type="hidden" name="tab" value={tab} />
            <input type="hidden" name="op" value="stage" />
            <label>
              Công trình
              <select required name="project" defaultValue={focus?.id || ""}>
                <option value="" disabled>
                  Chọn công trình
                </option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Giai đoạn
              <select name="stage" defaultValue={focus?.last?.stage}>
                {stages.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Phụ trách
              <input
                name="owner"
                defaultValue={focus?.last?.owner_name}
                required
              />
            </label>
            <label>
              Hạn giai đoạn
              <Field
                name="due"
                type="date"
                defaultValue={focus?.last?.due || today}
                required
              />
            </label>
            <label>
              Ghi chú
              <input required name="note" />
            </label>
            <button>Cập nhật</button>
          </form>
          {focus && (
            <>
              <h2>{focus.title}</h2>
              {log
                .filter((l) => l.project === focus.id)
                .map((l, i) => (
                  <div className="line4" key={i}>
                    <div>
                      {l.stage} · {l.owner_name} · {l.note}
                      <small>Hạn {displayDate(l.due)}</small>
                    </div>
                    <small>
                      {stamp(l.created_at)} · {l.actor}
                    </small>
                  </div>
                ))}
            </>
          )}
        </section>
      </>
    );
  }
  const rates = await read<Rate>(
    "staff_rates",
    staff ? "&id=eq." + user : "",
  ).catch(() => null);
  if (!rates) return missing;
  const all = entries.filter(
    (e) => e.kind === "shift" && (!staff || e.author === user),
  );
  const names = new Map(all.map((e) => [e.author, e.actor]));
  for (const r of rates) if (!staff || r.id === user) names.set(r.id, r.name);
  if (!names.has(user)) names.set(user, name);
  const employee = staff ? user : names.has(p.employee) ? p.employee : "";
  const es = all.filter(
    (e) => e.day.startsWith(month) && (!employee || e.author === employee),
  );
  const days = new Date(
    Date.UTC(+month.slice(0, 4), +month.slice(-2), 0),
  ).getUTCDate();
  const dateOf = (i: number) => month + "-" + String(i).padStart(2, "0");
  const chosen =
    p.day?.startsWith(month + "-") &&
    +p.day.slice(-2) > 0 &&
    +p.day.slice(-2) <= days
      ? p.day
      : today.startsWith(month)
        ? today
        : dateOf(1);
  const offset = (new Date(dateOf(1) + "T00:00Z").getUTCDay() + 6) % 7;
  const link = (m: string) =>
    "?tab=calendar&month=" + m + "&employee=" + employee;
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
        <a href={"?tab=times&month=" + month}>Bảng công tháng ↗</a>
      </div>
      <section>
        <div className="bar">
          <a aria-label="Tháng trước" href={move(-1)}>
            ←
          </a>
          <form>
            <input name="tab" type="hidden" value="calendar" />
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
          <a aria-label="Tháng sau" href={move(1)}>
            →
          </a>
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
              <a
                key={d}
                aria-label={displayDate(d)}
                className={
                  (d === chosen ? "sel8 " : "") +
                  (d === today ? "now8 " : "") +
                  (pending ? "wait8" : list.length ? "done8" : "")
                }
                href={link(month) + "&day=" + d + "#day8"}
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
              </a>
            );
          })}
        </div>
        <small>
          Xanh là đã duyệt · Cam là còn ca chờ · Giờ thường + giờ tăng ca
        </small>
      </section>
      <section id="day8">
        <div className="bar">
          <h2>
            {displayDate(chosen)} · {selected.length} ca
          </h2>
          {chosen <= today && (!employee || employee === user) && (
            <a href={"?tab=shift&day=" + chosen}>＋ Chấm công của tôi</a>
          )}
          {!staff && (
            <a href={"?tab=shift&day=" + chosen}>Xem ca trong ngày ↗</a>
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
