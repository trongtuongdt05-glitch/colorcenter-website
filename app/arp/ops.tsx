import { Smart } from "./smart";
import { Field } from "./fields";
import { stamp, displayDate } from "./clock";
import { load, read, type Project, type Contact, type Item } from "./store";
import { currency as cash, dateLabel as date, vietnamDay } from "./format";
import { summary, type Change, type Payment } from "./pay-model";
import { editRecord } from "./edit";
import { Export } from "./paper";
type Db = Awaited<ReturnType<typeof load>>;
type Task = {
  id: string;
  title: string;
  project: string;
  assignee: string;
  starts: string;
  ends: string;
  done: boolean;
};
type Doc = {
  id: string;
  project: string;
  title: string;
  category: string;
  archived: boolean;
  revision: number;
  actor: string;
  created_at: string;
  filename: string;
  link: string;
};
type Revision = {
  kind: string;
  actor: string;
  reason: string;
  created_at: string;
  prior: Record<string, string>;
  current_data: Record<string, string>;
};
type Notice = { title: string; label: string; url: string; urgent: boolean };
export function loadReminders(email: string) {
  return read<Task>(
    "tasks",
    email ? "&assignee=eq." + encodeURIComponent(email) : "",
  ).catch(() => null);
}
export function notices(
  db: Db,
  email: string,
  today: string,
  all: Task[] | null,
) {
  const jobs = db.projects;
  const titles = new Map(jobs.map((j) => [j.id, j.title]));
  const grouped = new Map<string, Db["entries"]>(),
    stock = new Map<string, number>();
  for (const e of db.entries) {
    if (e.project) {
      const list = grouped.get(e.project) || [];
      list.push(e);
      grouped.set(e.project, list);
    }
    if (e.item)
      stock.set(
        e.item,
        (stock.get(e.item) || 0) + (e.kind === "stockin" ? e.qty : -e.qty),
      );
  }
  const out: Notice[] = [];
  const limit = new Date(Date.parse(today) + 3 * 86400000)
    .toISOString()
    .slice(0, 10);
  const add = (title: string, label: string, url: string, urgent = false) =>
    out.push({ title, label, url, urgent });
  for (const t of all || [])
    if (
      !t.done &&
      (!email || t.assignee === email) &&
      (t.starts <= limit || t.ends <= limit)
    )
      add(
        t.title + " · " + (titles.get(t.project) || ""),
        "Hạn " + date(t.ends),
        "?tab=tasks&month=" + t.ends.slice(0, 7) + "#job-" + t.id,
        t.ends < today,
      );
  if (!email) {
    for (const j of jobs) {
      const es = grouped.get(j.id) || [];
      const due = es.reduce(
        (n, e) =>
          n +
          (["order", "change"].includes(e.kind)
            ? e.amount
            : e.kind === "receipt"
              ? -e.amount
              : 0),
        0,
      );
      if (due > 0 && j.due <= limit)
        add(
          j.title + " · " + cash(due),
          "Hạn thu " + date(j.due),
          "?tab=files&job=" + j.id,
          j.due < today,
        );
      if (
        es.some((e) => e.kind === "order") &&
        !es.some((e) => e.kind === "sign")
      )
        add(j.title, "Chờ ký hợp đồng", "?tab=sign&job=" + j.id);
    }
    for (const q of db.quotes)
      if (q.state === "Chờ duyệt")
        add(q.data.title, "Báo giá chờ duyệt", "?tab=quotes&quote=" + q.id);
    const pending = db.entries.filter((e) => e.kind === "shift" && !e.approved);
    if (pending.length)
      add(
        pending.length + " ca chưa duyệt",
        "Chấm công",
        "?tab=shift&pending=1",
      );
    for (const i of db.items) {
      const qty = +(stock.get(i.id) || 0).toFixed(3);
      if (qty <= i.minimum)
        add(
          i.name + " · " + +qty.toFixed(3) + " " + i.unit,
          "Tồn thấp",
          "?tab=item&focus=" + i.id,
          qty <= 0,
        );
    }
  }
  return {
    tasks: all,
    alerts: out.sort((a, b) => Number(b.urgent) - Number(a.urgent)),
  };
}
const norm = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replaceAll("đ", "d");
const meta = (kind: string, id: string, revision: number) => (
  <>
    <input name="kind" type="hidden" value={kind} />
    <input name="id" type="hidden" value={id} />
    <input name="revision" type="hidden" value={revision} />
  </>
);
const reason = (
  <label>
    Lý do
    <input required name="reason" maxLength={300} />
  </label>
);
const types: Record<string, string> = {
  customer: "Khách hàng",
  supplier: "Nhà cung cấp",
  item: "Vật tư",
  project: "Dự án",
  document: "Tài liệu",
};
export async function Ops({
  db,
  p,
  tab,
  month,
  today,
  staff,
  senior,
  alerts,
  tasks,
}: {
  db: Db;
  p: Record<string, string>;
  tab: string;
  month: string;
  today: string;
  staff: boolean;
  senior: boolean;
  alerts: Notice[];
  tasks: Task[] | null;
}) {
  const { projects, contacts, entries, items, quotes } = db;
  const project = (id: string) =>
    projects.find((j) => j.id === id)?.title || "";
  const issue = (
    <section role="alert">
      Chưa đọc được dữ liệu. Kiểm tra kết nối và SQL của V6, V7.
    </section>
  );
  const term = String(p.q || "").trim();
  const match = (v: string) =>
    norm(term)
      .split(/\s+/)
      .every((k) => norm(v).includes(k));
  if (tab === "alerts")
    return (
      <section>
        <div className="bar">
          <h2>Cần xử lý · {alerts.length}</h2>
          <Smart href="?tab=tasks">Lịch thi công ↗</Smart>
        </div>
        <p>
          Công việc đang mở hoặc sắp bắt đầu trong 3 ngày tới.
          {staff
            ? ""
            : " Bao gồm công nợ đến hạn trong 3 ngày, đơn chờ ký, ca và báo giá chờ duyệt, vật tư thấp."}
        </p>
        {!tasks && issue}
        {alerts.map((n, i) => (
          <Smart className="line4" key={i} href={n.url}>
            <b>{n.title}</b>
            <span className={n.urgent ? "late4" : ""}>{n.label} ↗</span>
          </Smart>
        ))}
        {tasks && !alerts.length && <p>Không có thông báo cần xử lý.</p>}
      </section>
    );
  if (tab === "search") {
    const hits: Notice[] = [];
    const add = (label: string, title: string, url: string) => {
      if (term && match(label + " " + title))
        hits.push({ label, title, url, urgent: false });
    };
    for (const t of tasks || [])
      add(
        "Công việc",
        t.title + " · " + project(t.project),
        "?tab=tasks&month=" + t.starts.slice(0, 7) + "#job-" + t.id,
      );
    let missing = !tasks;
    if (!staff && term) {
      for (const j of projects)
        add(
          "Dự án",
          "DA-" +
            j.code +
            " · " +
            j.title +
            " · " +
            j.address +
            " · " +
            contacts.find((c) => c.id === j.customer)?.name,
          "?tab=project&detail=" + j.id,
        );
      for (const c of contacts)
        add(
          types[c.kind],
          c.name + " · " + c.phone + " · " + c.address,
          "?tab=" + c.kind + "&focus=" + c.id,
        );
      for (const i of items)
        add("Vật tư", i.name + " · " + i.unit, "?tab=item&focus=" + i.id);
      for (const q of quotes)
        add(
          "Báo giá",
          "BG-" +
            String(q.id).padStart(4, "0") +
            " · " +
            q.data.customer +
            " · " +
            q.data.title,
          "?tab=quotes&quote=" + q.id,
        );
      for (const e of entries)
        if (e.kind !== "shift")
          add(
            (
              {
                sign: "Hợp đồng",
                change: "Phụ lục",
                receipt: "Phiếu thu",
                expense: "Phiếu chi",
                order: "Đơn hàng",
                stockin: "Nhập kho",
                stockout: "Xuất kho",
              } as Record<string, string>
            )[e.kind],
            e.note + " · " + project(e.project) + " · " + date(e.day),
            "?tab=" + e.kind + (e.project ? "&job=" + e.project : ""),
          );
      const docs = await read<Doc>("documents", "&archived=eq.false").catch(
        () => null,
      );
      const inv = await read<{
        number: string;
        party: string;
        project: string;
      }>("invoices").catch(() => null);
      missing = missing || !docs || !inv;
      for (const x of docs || [])
        add(
          "Tài liệu",
          x.category + " · " + x.title + " · " + project(x.project),
          "?tab=docs&job=" + x.project,
        );
      for (const x of inv || [])
        add(
          "Hóa đơn",
          x.number + " · " + x.party + " · " + project(x.project),
          "?tab=files&job=" + x.project,
        );
    }
    return (
      <section>
        <form className="find7">
          <input type="hidden" name="tab" value="search" />
          <input
            type="search"
            name="q"
            defaultValue={term}
            required
            autoFocus
            placeholder={
              staff
                ? "Tìm việc được giao"
                : "Tên khách hàng, số điện thoại, mã báo giá, hợp đồng…"
            }
          />
          <button>Tìm kiếm</button>
        </form>
        {missing && (
          <p role="alert">
            Có nguồn dữ liệu chưa tải được. Kết quả có thể chưa đầy đủ.
          </p>
        )}
        {term && <h2>{hits.length} kết quả</h2>}
        {hits.map((h, i) => (
          <Smart className="line4" key={i} href={h.url}>
            <span>{h.title}</span>
            <b>{h.label} ↗</b>
          </Smart>
        ))}
      </section>
    );
  }
  if (staff) return null;
  if (tab === "edit" && senior) {
    const kind = p.kind;
    const list = [
      ...projects.map((x) => ({ ...x, kind: "project", name: x.title })),
      ...contacts,
      ...items.map((x) => ({ ...x, kind: "item" })),
    ];
    const r = list.find((x) => x.id === p.id && x.kind === kind) as
      (Project & Contact & Item & { revision: number }) | undefined;
    const log = await read<Revision>(
      "revisions",
      r ? "&target=eq." + r.id : "",
    ).catch(() => null);
    if (!log) return issue;
    const fields: Record<string, string> = {
      name: "Tên",
      title: "Công trình",
      due: "Hạn thu",
      address: "Địa chỉ",
      phone: "SĐT",
      minimum: "Tồn tối thiểu",
      archived: "Lưu trữ",
    };
    return (
      <>
        {r ? (
          <section>
            <div className="bar">
              <h2>Sửa {types[kind].toLowerCase()}</h2>
              <Smart href="?tab=edit">Danh sách ↗</Smart>
            </div>
            <form action={editRecord} className="entry">
              {meta(kind, r.id, r.revision)}
              <label>
                Tên
                <input name="name" required defaultValue={r.name} />
              </label>
              {kind === "item" ? (
                <label>
                  Tồn tối thiểu
                  <Field
                    name="minimum"
                    type="number"
                    min="0"
                    step="0.001"
                    required
                    defaultValue={r.minimum}
                  />
                </label>
              ) : (
                <>
                  <label>
                    Địa chỉ
                    <input name="address" required defaultValue={r.address} />
                  </label>
                  {kind === "project" ? (
                    <label>
                      Hạn thu
                      <Field
                        name="due"
                        type="date"
                        required
                        defaultValue={r.due}
                      />
                    </label>
                  ) : (
                    <label>
                      Điện thoại
                      <input name="phone" required defaultValue={r.phone} />
                    </label>
                  )}
                </>
              )}
              {reason}
              <button>Lưu thay đổi</button>
            </form>
            <p>Giữ nguyên mã, số tiền và nội dung báo giá đã lưu.</p>
          </section>
        ) : (
          <section>
            <form className="find7">
              <input type="hidden" name="tab" value="edit" />
              <input
                name="q"
                defaultValue={term}
                placeholder="Tìm bản ghi cần sửa"
              />
              <button>Tìm</button>
            </form>
            {list
              .filter((x) => match(x.name + " " + types[x.kind]))
              .map((x) => (
                <Smart
                  key={x.id}
                  className="line4"
                  href={"?tab=edit&kind=" + x.kind + "&id=" + x.id}
                >
                  {x.name}
                  <b>{types[x.kind]} · Sửa ↗</b>
                </Smart>
              ))}
          </section>
        )}
        <section>
          <h2>Lịch sử thay đổi</h2>
          {log
            .sort((a, b) => b.created_at.localeCompare(a.created_at))
            .map((l, i) => (
              <details key={i} className="person6">
                <summary>
                  {stamp(l.created_at)} · {l.actor} ·{" "}
                  {l.prior.name || l.prior.title} · {l.reason}
                </summary>
                {Object.keys(fields)
                  .filter((k) => l.prior[k] !== l.current_data[k])
                  .map((k) => (
                    <p key={k}>
                      {fields[k]} ·{" "}
                      {k === "due"
                        ? displayDate(l.prior[k])
                        : String(l.prior[k])}{" "}
                      →{" "}
                      {k === "due"
                        ? displayDate(l.current_data[k])
                        : String(l.current_data[k])}
                    </p>
                  ))}
              </details>
            ))}
        </section>
      </>
    );
  }
  if (tab === "docs") {
    const docs = await read<Doc>("documents").catch(() => null);
    if (!docs) return issue;
    const selected = projects.find((j) => j.id === p.job);
    const archived = p.archived === "1";
    const list = docs
      .filter(
        (d) =>
          d.archived === archived &&
          (!selected || selected.id === d.project) &&
          match(d.title + " " + d.category + " " + project(d.project)),
      )
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    const pick = (
      <select name="project" defaultValue={selected?.id || ""} required>
        <option value="" disabled>
          Chọn công trình
        </option>
        {projects.map((j) => (
          <option key={j.id} value={j.id}>
            DA-{j.code} · {j.title}
          </option>
        ))}
      </select>
    );
    return (
      <>
        <section>
          <h2>Thêm tài liệu</h2>
          <form
            className="entry"
            action="/arp/document"
            method="post"
            encType="multipart/form-data"
          >
            <label>Dự án{pick}</label>
            <label>
              Phân loại
              <select name="category">
                {[
                  "Hợp đồng",
                  "Phụ lục",
                  "Thiết kế",
                  "Nghiệm thu",
                  "Bảo hành",
                  "Khác",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Tên tài liệu
              <input name="title" maxLength={220} required />
            </label>
            <label>
              PDF, JPG, PNG · tối đa 4 MB
              <input
                type="file"
                name="file"
                accept="application/pdf,image/png,image/jpeg"
              />
            </label>
            <label>
              Hoặc liên kết HTTPS
              <input type="url" name="link" />
            </label>
            <button>Lưu tài liệu</button>
          </form>
        </section>
        <section>
          <div className="bar">
            <h2>
              {archived ? "Đã lưu trữ" : "Tài liệu"} · {list.length}
            </h2>
            <Smart
              href={
                "?tab=docs&archived=" +
                (archived ? "0" : "1") +
                "&job=" +
                (selected?.id || "")
              }
            >
              {archived ? "Đang dùng" : "Xem lưu trữ"} ↗
            </Smart>
          </div>
          <form className="find7">
            <input name="tab" type="hidden" value="docs" />
            <input name="archived" type="hidden" value={archived ? "1" : "0"} />
            <select name="job" defaultValue={selected?.id || ""}>
              <option value="">Tất cả công trình</option>
              {projects.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
            </select>
            <input
              name="q"
              defaultValue={term}
              placeholder="Tên, loại tài liệu"
            />
            <button>Lọc</button>
          </form>
          {list.map((d) => (
            <div className="line4" key={d.id}>
              <div>
                <b>
                  {d.title} · {d.category}
                </b>
                <small>
                  {project(d.project)} · {d.actor} ·{" "}
                  {date(vietnamDay(new Date(d.created_at)))}
                </small>
              </div>
              {!archived &&
                (d.link?.startsWith("https://") ? (
                  <Smart href={d.link} target="_blank" rel="noreferrer">
                    Mở liên kết ↗
                  </Smart>
                ) : (
                  <Smart href={"/arp/document?id=" + d.id}>Tải file ↓</Smart>
                ))}
              {senior && (
                <details>
                  <summary>{archived ? "Khôi phục" : "Lưu trữ"}</summary>
                  <form action={editRecord}>
                    {meta("document", d.id, d.revision)}
                    {reason}
                    <button>Xác nhận</button>
                  </form>
                </details>
              )}
            </div>
          ))}
        </section>
      </>
    );
  }
  const [changes, payments] = await Promise.all([
    read<Change>("pay_changes"),
    read<Payment>("supplier_payments"),
  ]).catch(() => [null, null]);
  if (!changes || !payments) return issue;
  const period = (m: string) =>
    summary(
      entries.filter((e) => e.day.startsWith(m)),
      changes.filter((c) => c.day.startsWith(m)),
    );
  const v = period(month);
  const trend = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(month + "-01T00:00:00Z");
    d.setUTCMonth(d.getUTCMonth() + i - 5);
    const m = d.toISOString().slice(0, 7);
    return { m, v: period(m) };
  });
  const max = Math.max(
    1,
    ...trend.flatMap((t) => [Math.abs(t.v[0]), t.v[0] - t.v[6]]),
  );
  const receivables = entries.reduce(
    (s, e) =>
      s +
      (e.kind === "order" || e.kind === "change"
        ? e.amount
        : e.kind === "receipt"
          ? -e.amount
          : 0),
    0,
  );
  const debts =
    entries.reduce((n, e) => n + (e.kind === "stockin" ? e.amount : 0), 0) -
    payments.reduce((n, e) => n + (e.voided ? 0 : e.amount), 0);
  const cols = [
    "Giá trị đơn",
    "Đã thu",
    "Xuất kho",
    "Chi trực tiếp",
    "Công đã duyệt",
    "Thưởng và phụ cấp thêm",
    "Lãi tạm tính",
  ];
  return (
    <>
      <div className="hero">
        <div>
          ĐIỀU HÀNH TÀI CHÍNH
          <h1>
            Tháng {month.slice(5)}/{month.slice(0, 4)}
          </h1>
          Biên lãi tạm tính ·{" "}
          {v[0] > 0 ? ((100 * v[6]) / v[0]).toFixed(1) + "%" : "—"}
        </div>
        <form>
          <input type="hidden" name="tab" value="finance" />
          <Field
            name="month"
            key={month}
            type="month"
            defaultValue={month}
            required
          />
          <button>Xem kỳ</button>
        </form>
      </div>
      <div className="cards">
        {[0, 1, 2, 6].map((i) => (
          <Smart href={"?tab=annual&month=" + month} key={i}>
            {i === 2 ? "Tổng chi phí" : cols[i]}
            <b className={i === 6 && v[i] < 0 ? "late4" : ""}>
              {cash(i === 2 ? v[0] - v[6] : v[i])}
            </b>
          </Smart>
        ))}
      </div>
      <div className="split4">
        <section>
          <div className="bar">
            <h2>So sánh 6 tháng</h2>
            <Export
              filename={"ColorC-Tai-chinh-" + month + ".csv"}
              rows={[
                ["Kỳ", ...cols],
                ...trend.map((t) => [displayDate(t.m), ...t.v]),
              ]}
            />
          </div>
          <p>Giá trị đơn và phụ lục (xanh) · Chi phí (cam)</p>
          {trend.map((t) => (
            <Smart
              className="trend7"
              key={t.m}
              href={"?tab=finance&month=" + t.m}
            >
              <span>
                {t.m.slice(5)}/{t.m.slice(0, 4)}
              </span>
              <div>
                <div
                  style={{
                    width: (Math.abs(t.v[0]) * 100) / max + "%",
                    background: t.v[0] < 0 ? "#bc412d" : "#127d80",
                  }}
                />
                <div style={{ width: ((t.v[0] - t.v[6]) * 100) / max + "%" }} />
              </div>
              <small>
                {cash(t.v[0])}
                <br />
                {cash(t.v[0] - t.v[6])}
              </small>
            </Smart>
          ))}
        </section>
        <section>
          <h2>Chi phí trong kỳ</h2>
          {[2, 3, 4, 5].map((i) => (
            <div className="line4" key={i}>
              {cols[i]}
              <b>{cash(v[i])}</b>
            </div>
          ))}
          <h2>Công nợ hiện tại · mọi kỳ</h2>
          <Smart className="line4" href="?tab=debt">
            Khách còn nợ<b>{cash(receivables)}</b>
          </Smart>
          <Smart className="line4" href="?tab=payable">
            Phải trả nhà cung cấp<b>{cash(debts)}</b>
          </Smart>
        </section>
      </div>
      <p>
        Lãi tạm tính theo giá trị đơn gồm VAT và phụ lục trong kỳ, trừ chi phí
        ghi nhận cùng kỳ. Đã thu dùng để đối chiếu. Không trừ lại tiền trả nhà
        cung cấp hoặc tạm ứng.
      </p>
    </>
  );
}
