import { Smart } from "./smart";
import { read, type Entry, type Project } from "./store";
import type { Quote } from "./math";
import { currency as cash, dateLabel as date, vietnamDay } from "./format";
import { Print, Export } from "./paper";
type Job = Project & {
  name: string;
  total: number;
  paid: number;
  left: number;
  order?: Entry;
  signed?: Entry;
};
type Invoice = {
  id: string;
  direction: string;
  number: string;
  party: string;
  day: string;
  net: number;
  vat: number;
  url: string | null;
};
const id = (n: number) => "BG-" + String(n).padStart(4, "0");
export async function Files({
  jobs,
  entries,
  quotes,
  p,
  today,
}: {
  jobs: Job[];
  entries: Entry[];
  quotes: Quote[];
  p: Record<string, string>;
  today: string;
}) {
  const r = jobs.find((j) => j.id === p.job);
  const all = "?tab=files";
  if (!r) {
    const status = (j: Job) =>
      j.signed ? "Đã ký" : j.order ? "Chờ ký" : "Chưa chốt";
    const rows = jobs.filter(
      (j) =>
        (!p.state || p.state === status(j)) &&
        [j.name, j.customer, j.signed?.note]
          .join(" ")
          .toLowerCase()
          .includes(
            String(p.q || "")
              .trim()
              .toLowerCase(),
          ),
    );
    const cols = [
      "Công trình",
      "Khách hàng",
      "Trạng thái",
      "Hợp đồng",
      "Giá trị",
      "Đã thu",
      "Còn lại",
      "Hạn thu",
    ];
    return (
      <>
        <div className="hero">
          <div>
            QUẢNG CÁO COLOR C<h1>Hồ sơ công trình</h1>
            {jobs.filter((j) => j.signed).length} đã ký ·{" "}
            {jobs.filter((j) => j.order && !j.signed).length} chờ ký
          </div>
          <Export
            rows={[
              cols,
              ...rows.map((j) => [
                j.name,
                j.customer,
                status(j),
                j.signed?.note || "",
                j.total,
                j.paid,
                j.left,
                date(j.due),
              ]),
            ]}
          />
        </div>
        <section>
          <div className="bar">
            <h2>Danh sách · {rows.length}</h2>
            <form className="search5">
              <input type="hidden" name="tab" value="files" />
              <input
                name="q"
                defaultValue={p.q}
                placeholder="Công trình, khách, số HĐ"
              />
              <select name="state" defaultValue={p.state || ""}>
                <option value="">Mọi trạng thái</option>
                {["Chưa chốt", "Chờ ký", "Đã ký"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <button>Lọc</button>
            </form>
          </div>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {cols.map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((j) => (
                  <tr key={j.id}>
                    <td>
                      <Smart href={all + "&job=" + j.id}>{j.name} ↗</Smart>
                    </td>
                    <td>{j.customer}</td>
                    <td>
                      <span className={j.signed ? "signed5" : "wait5"}>
                        {status(j)}
                      </span>
                    </td>
                    <td>{j.signed?.note || "—"}</td>
                    <td>{cash(j.total)}</td>
                    <td>{cash(j.paid)}</td>
                    <td>{cash(j.left)}</td>
                    <td className={j.left > 0 && j.due < today ? "late4" : ""}>
                      {date(j.due)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!rows.length && <p>Không có công trình phù hợp.</p>}
        </section>
      </>
    );
  }
  const es = entries
    .filter((e) => e.project === r.id)
    .sort(
      (a, b) =>
        a.day.localeCompare(b.day) || a.created_at.localeCompare(b.created_at),
    );
  const base = all + "&job=" + r.id,
    qs = quotes.filter((q) => q.project_id === r.id),
    order = r.order,
    sign = r.signed;
  const changes = es.filter((e) => e.kind === "change"),
    paid = es.filter((e) => e.kind === "receipt");
  const slip = es.find(
    (e) => e.id === p.slip && ["receipt", "expense"].includes(e.kind),
  );
  const payOut = slip?.kind === "expense";
  if (p.slip && !slip)
    return (
      <section>
        Phiếu đã hủy hoặc không thuộc dự án này.{" "}
        <Smart href={base}>Về hồ sơ</Smart>
      </section>
    );
  if (slip || (p.print === "balance" && order)) {
    return (
      <section className="paper5">
        <div className="bar tools">
          <Smart href={base}>← Hồ sơ công trình</Smart>
          <Print />
        </div>
        <div className="quote4">
          <img src="/media/logo.png" width={78} height={78} alt="Color C" />
          <div>
            <b>QUẢNG CÁO COLOR C</b>
            <h2>
              {slip
                ? payOut
                  ? "PHIẾU CHI"
                  : "PHIẾU THU"
                : "ĐỐI CHIẾU CÔNG NỢ"}
            </h2>
          </div>
        </div>
        <p>
          {slip
            ? (payOut ? "PC-" : "PT-") +
              slip.id.slice(0, 8).toUpperCase() +
              " · Lần ghi " +
              (slip.revision + 1)
            : "DA-" + r.code}
          　·　Ngày {date(slip?.day || today)}
        </p>
        <h2>{r.title}</h2>
        <p>Khách hàng · {r.customer}</p>
        <p>Địa chỉ thi công · {r.address}</p>
        {sign && !slip && (
          <p>
            Hợp đồng · {sign.note}　/　Ngày ký {date(sign.day)}
          </p>
        )}
        {slip ? (
          <>
            <p>{payOut ? "Người nhận" : "Người nộp"}　……………………………………………</p>
            <p>Nội dung · {slip.note}</p>
            <h2>Số tiền　{cash(slip.amount)}</h2>
            <p>Người ghi phiếu · {slip.actor}</p>
          </>
        ) : (
          <>
            <table>
              <thead>
                <tr>
                  <th>Ngày</th>
                  <th>Diễn giải</th>
                  <th>Giá trị đơn</th>
                  <th>Đã thu</th>
                </tr>
              </thead>
              <tbody>
                {es
                  .filter((e) =>
                    ["order", "change", "receipt"].includes(e.kind),
                  )
                  .map((e) => (
                    <tr key={e.id}>
                      <td>{date(e.day)}</td>
                      <td>
                        {e.kind === "order"
                          ? "Đơn theo " + id(e.quote)
                          : e.kind === "receipt"
                            ? "Thanh toán " + (paid.indexOf(e) + 1)
                            : "Phụ lục " + (changes.indexOf(e) + 1)}
                      </td>
                      <td>{e.kind === "receipt" ? "—" : cash(e.amount)}</td>
                      <td>{e.kind === "receipt" ? cash(e.amount) : "—"}</td>
                    </tr>
                  ))}
                <tr>
                  <td colSpan={2}>
                    <b>Tổng cộng</b>
                  </td>
                  <td>{cash(r.total)}</td>
                  <td>{cash(r.paid)}</td>
                </tr>
              </tbody>
            </table>
            <h2>Còn phải thu　{cash(r.left)}</h2>
            <p>Hạn thanh toán · {date(r.due)}</p>
          </>
        )}
        <div className="sign5">
          <b>
            {slip ? (payOut ? "Người chi" : "Người thu") : "Đại diện Color C"}
          </b>
          <b>
            {slip
              ? payOut
                ? "Người nhận"
                : "Người nộp"
              : "Đại diện khách hàng"}
          </b>
        </div>
      </section>
    );
  }
  const invoices = await read<Invoice>("invoices", "&project=eq." + r.id).catch(
    () => null,
  );
  const pct = r.total ? Math.min(100, (100 * r.paid) / r.total) : 0;
  return (
    <>
      <div className="hero">
        <div>
          <Smart className="back4" href={all}>
            ← Tất cả hồ sơ
          </Smart>
          <h1>{r.name}</h1>
          {r.customer} · {r.address}
        </div>
        {order ? (
          <Smart href={base + "&print=balance"}>In đối chiếu công nợ</Smart>
        ) : (
          <Smart href={"?tab=quotes&new=1&job=" + r.id}>＋ Lập báo giá</Smart>
        )}
      </div>
      <section className="flow5">
        {[
          ["Báo giá", qs.length + " bản", qs.length],
          ["Đơn hàng", order ? cash(order.amount) : "Chưa chốt", order],
          ["Hợp đồng", sign?.note || "Chưa ký", sign],
          ["Thanh toán", r.total ? pct.toFixed(1) + "%" : "—", paid.length],
        ].map(([k, v, on], i) => (
          <div key={i} className={on ? "active5" : ""}>
            <b>{i + 1}</b>
            <div>
              {String(k)}
              <small>{String(v)}</small>
            </div>
          </div>
        ))}
      </section>
      <div className="split4">
        <section>
          <div className="bar">
            <h2>Giá trị công trình</h2>
            <Smart href={"?tab=project&detail=" + r.id}>Xem chi phí ↗</Smart>
          </div>
          {order ? (
            <>
              <Smart
                className="line4"
                href={"?tab=quotes&quote=" + order.quote}
              >
                Đơn gốc · {id(order.quote)}
                <b>{cash(order.amount)}</b>
              </Smart>
              {changes.map((c) => (
                <div className="line4" key={c.id}>
                  <div>
                    {c.note}
                    <small>Phụ lục · {date(c.day)}</small>
                  </div>
                  <b>{cash(c.amount)}</b>
                </div>
              ))}
              <div className="line4">
                Sau phụ lục<b>{cash(r.total)}</b>
              </div>
              <Smart
                className="line4"
                href={"?tab=" + (sign ? "change" : "sign") + "&job=" + r.id}
              >
                {sign ? "＋ Thêm phụ lục" : "＋ Ghi nhận ký hợp đồng"}
              </Smart>
            </>
          ) : (
            <p>Chọn báo giá đã duyệt bên dưới để chốt đơn.</p>
          )}
        </section>
        <section>
          <h2>Còn phải thu</h2>
          <h1 className={r.left > 0 && r.due < today ? "late4" : ""}>
            {cash(r.left)}
          </h1>
          <progress value={pct} max="100" />
          <p>
            Đã thu {cash(r.paid)} · Hạn {date(r.due)}
          </p>
          {r.left > 0 && (
            <Smart href={"?tab=receipt&job=" + r.id}>
              ＋ Ghi nhận thanh toán
            </Smart>
          )}
        </section>
      </div>
      <section>
        <div className="bar">
          <h2>Báo giá · {qs.length}</h2>
          <Smart href={"?tab=quotes&new=1&job=" + r.id}>＋ Lập báo giá</Smart>
        </div>
        {qs.map((q) => (
          <div className="line4" key={q.id}>
            <Smart href={"?tab=quotes&quote=" + q.id}>
              {id(q.id)} · {date(vietnamDay(new Date(q.created_at)))}
            </Smart>
            <span>{order?.quote === q.id ? "Đã chốt" : q.state}</span>
            <b>{cash(q.total)}</b>
            {!order && q.state === "Đã duyệt" && (
              <Smart href={"?tab=order&job=" + r.id + "&quote=" + q.id}>
                Chốt đơn →
              </Smart>
            )}
          </div>
        ))}
      </section>
      <section>
        <h2>Phiếu thu và chi trực tiếp</h2>
        {es
          .filter((e) => ["receipt", "expense"].includes(e.kind))
          .map((e) => (
            <Smart key={e.id} className="line4" href={base + "&slip=" + e.id}>
              <span>
                {date(e.day)} · {e.kind === "receipt" ? "Thu" : "Chi"} ·{" "}
                {e.note}
              </span>
              <b>{cash(e.amount)}　In ↗</b>
            </Smart>
          ))}
        {!es.some((e) => ["receipt", "expense"].includes(e.kind)) && (
          <p>Chưa có phiếu.</p>
        )}
      </section>
      <section>
        <div className="bar">
          <h2>Hóa đơn và chứng từ</h2>
          <Smart href={"?tab=docs&job=" + r.id}>Kho tài liệu ↗</Smart>
        </div>
        {invoices === null ? (
          <p role="alert">Không tải được hóa đơn.</p>
        ) : invoices.length ? (
          invoices.map((i) => (
            <div className="line4" key={i.id}>
              <span>
                {i.direction} · {i.number} · {i.party}
                <small>{date(i.day)}</small>
              </span>
              <b>{cash(i.net + i.vat)}</b>
              {i.url?.startsWith("https://") ? (
                <Smart href={i.url} target="_blank" rel="noreferrer">
                  Mở chứng từ ↗
                </Smart>
              ) : (
                <span>Thiếu liên kết</span>
              )}
            </div>
          ))
        ) : (
          <p>Chưa ghi nhận hóa đơn.</p>
        )}
        <Smart href="?tab=invoices">Sổ hóa đơn ↗</Smart>
      </section>
    </>
  );
}
