import { currency as cash, dateLabel as date } from "./format";
import type { Entry, Project } from "./store";
import type { Quote } from "./math";
export function Detail({
  r,
  events,
  quotes,
  names,
}: {
  r: Omit<Project, "customer"> & {
    customer: string;
    name: string;
    spent: number;
    paid: number;
    total: number;
    left: number;
  };
  events: Entry[];
  quotes: Quote[];
  names: Record<string, string>;
}) {
  const types = ["expense", "stockout", "shift"];
  const costs = types.map((k) =>
    events.reduce((s, e) => s + (e.kind === k ? e.amount : 0), 0),
  );
  const gain = r.total - r.spent;
  return (
    <>
      <div className="hero">
        <div>
          <a className="back4" href="?tab=project">
            ← Dự án
          </a>
          <h1>{r.name}</h1>
          {r.customer} · {r.address}
        </div>
        <a href={"?tab=files&job=" + r.id}>Hồ sơ công trình ↗</a>
        <a href={"?tab=quotes&new=1&job=" + r.id}>＋ Lập báo giá</a>
      </div>
      <div className="cards">
        {[
          ["Giá trị đơn", r.total, "order"],
          ["Đã thu", r.paid, "receipt"],
          ["Còn phải thu", r.left, "debt"],
          ["Chênh lệch tạm tính", gain, "profit"],
        ].map(([title, value, t]) => (
          <a key={t} href={"?tab=" + t + "&job=" + r.id}>
            {title}
            <b className={Number(value) < 0 ? "red" : ""}>
              {cash(Number(value))}
            </b>
          </a>
        ))}
      </div>
      <div className="split4">
        <section>
          <div className="bar">
            <h2>Chi phí công trình</h2>
            <b>{cash(r.spent)}</b>
          </div>
          {costs.map((c, i) => (
            <div className="cost4" key={i}>
              <span>
                {["Chi trực tiếp", "Vật tư xuất kho", "Công đã duyệt"][i]}
              </span>
              <b>{cash(c)}</b>
              <meter min={0} max={Math.max(1, r.spent)} value={c} />
            </div>
          ))}
          <small>
            Hạn thu {date(r.due)} · Chênh lệch tính trên giá trị đơn gồm VAT và
            phụ lục.
          </small>
        </section>
        <section>
          <h2>Báo giá · {quotes.length}</h2>
          {quotes.map((q) => (
            <a key={q.id} className="line4" href={"?tab=quotes&quote=" + q.id}>
              BG-{String(q.id).padStart(4, "0")} · {q.state}
              <b>{cash(q.total)}</b>
            </a>
          ))}
          {!quotes.length && <p>Chưa có báo giá gắn với dự án.</p>}
        </section>
      </div>
      <section>
        <div className="bar">
          <h2>Nhật ký công trình</h2>
          {["receipt", "expense", "stockout"].map((t) => (
            <a key={t} href={"?tab=" + t + "&job=" + r.id}>
              ＋ {names[t]}
            </a>
          ))}
        </div>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {["Ngày", "Nghiệp vụ", "Nội dung", "Người ghi", "Giá trị"].map(
                  (k) => (
                    <th key={k}>{k}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id}>
                  <td>{date(e.day)}</td>
                  <td>{names[e.kind]}</td>
                  <td>{e.note}</td>
                  <td>{e.actor}</td>
                  <td>
                    {e.kind === "shift" && !e.approved
                      ? "Chờ duyệt"
                      : e.kind === "sign"
                        ? "—"
                        : cash(e.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!events.length && <p>Chưa phát sinh giao dịch.</p>}
      </section>
    </>
  );
}
