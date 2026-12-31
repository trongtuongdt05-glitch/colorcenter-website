import { Smart } from "./smart";
import { currency as cash, dateLabel as date } from "./format";
import type { Entry, Project } from "./store";
import type { Quote } from "./math";
export function Detail({
  senior,
  r,
  events,
  quotes,
  names,
}: {
  senior: boolean;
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
    events.reduce(
      (s, e) =>
        s + (e.kind === k && (k !== "shift" || e.approved) ? e.amount : 0),
      0,
    ),
  );
  const gain = r.total - r.spent;
  return (
    <>
      <div className="hero">
        <div>
          <Smart className="back4" href="?tab=project">
            ← Dự án
          </Smart>
          <h1>{r.name}</h1>
          {r.customer} · {r.address}
        </div>
        <Smart href={"?tab=files&job=" + r.id}>Hồ sơ công trình ↗</Smart>
        <Smart href={"?tab=quotes&new=1&job=" + r.id}>＋ Lập báo giá</Smart>
      </div>
      <div className="cards">
        {[
          ["Giá trị đơn", r.total, "order"],
          ["Đã thu", r.paid, "receipt"],
          ["Còn phải thu", r.left, "debt"],
          ["Lãi trước hoa hồng", gain, "profit"],
        ].map(([title, value, t]) => (
          <Smart key={t} href={"?tab=" + t + "&job=" + r.id}>
            {title}
            <b className={Number(value) < 0 ? "red" : ""}>
              {cash(Number(value))}
            </b>
          </Smart>
        ))}
      </div>
      <section>
        <div className="bar">
          {senior && (
            <Smart className="log9" href={"/arp/quyet-toan?job=" + r.id}>
              Quyết toán & hoa hồng
            </Smart>
          )}
          <Smart href={"?tab=item&job=" + r.id}>Chọn vật tư xuất kho</Smart>
          <Smart href={"?tab=shift&job=" + r.id}>Chấm công</Smart>
          <Smart href={"?tab=shift&pending=1&job=" + r.id}>
            Chờ duyệt (
            {events.filter((e) => e.kind === "shift" && !e.approved).length})
          </Smart>
        </div>
        <p>
          Giờ công đã duyệt ·{" "}
          <b>
            {
              +events
                .filter((e) => e.kind === "shift" && e.approved)
                .reduce((s, e) => s + e.qty, 0)
                .toFixed(3)
            }{" "}
            giờ thường
          </b>{" "}
          ·{" "}
          <b>
            {
              +events
                .filter((e) => e.kind === "shift" && e.approved)
                .reduce((s, e) => s + e.overtime, 0)
                .toFixed(3)
            }{" "}
            giờ tăng ca
          </b>
        </p>
      </section>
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
            <Smart
              key={q.id}
              className="line4"
              href={"?tab=quotes&quote=" + q.id}
            >
              BG-{String(q.id).padStart(4, "0")} · {q.state}
              <b>{cash(q.total)}</b>
            </Smart>
          ))}
          {!quotes.length && <p>Chưa có báo giá gắn với dự án.</p>}
        </section>
      </div>
      <section>
        <div className="bar">
          <h2>Nhật ký công trình</h2>
          {["receipt", "expense", "stockout"].map((t) => (
            <Smart key={t} href={"?tab=" + t + "&job=" + r.id}>
              ＋ {names[t]}
            </Smart>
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
                  <td>
                    {e.kind === "stockout" && (
                      <Smart href={"?tab=item&focus=" + e.item}>
                        Thẻ kho · {e.qty.toLocaleString("en-US")} ↗{" "}
                      </Smart>
                    )}
                    {e.kind === "shift" && (
                      <Smart
                        href={
                          "/arp/lich?day=" + e.day + "&employee=" + e.author
                        }
                      >
                        {e.qty.toLocaleString("en-US")}h +{" "}
                        {e.overtime.toLocaleString("en-US")}h ↗{" "}
                      </Smart>
                    )}
                    {e.note}
                  </td>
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
