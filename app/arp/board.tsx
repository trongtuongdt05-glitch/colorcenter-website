import { Smart } from "./smart";
import Calendar from "./calendar";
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
  roster,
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
  roster: Pick<Rate, "id" | "name">[] | null;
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
                    <Smart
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
                    </Smart>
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
  if (!roster) return missing;
  return (
    <Calendar
      key={month + "-" + p.day + "-" + p.employee + "-" + user}
      {...{
        month,
        today,
        user,
        name,
        staff,
        entries,
        projects,
        rates: roster.map(({ id, name }) => ({ id, name })),
        initialDay: p.day,
        initialEmployee: p.employee,
      }}
    />
  );
}
