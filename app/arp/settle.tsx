import { read, type Entry } from "./store";
import type { Margin, Award, Person } from "./margin";
import { Ledger, Plan } from "./settle-ui";
import { Smart } from "./smart";
import { z } from "zod";
import "./v10.css";
export async function Settle({ job, today }: { job?: string; today: string }) {
  try {
    if (!job)
      return <Ledger data={await read<Margin>("margins")} today={today} />;
    if (!z.string().uuid().safeParse(job).success)
      return <Smart href="/arp/quyet-toan">Chọn lại công trình</Smart>;
    const filter = "&project=eq." + job;
    const [[m], rates, shifts, awards] = await Promise.all([
      read<Margin>("margins", "&id=eq." + job),
      read<{ id: string; name: string }>("staff_rates", "&select=id,name"),
      read<Entry>(
        "events",
        filter +
          "&kind=eq.shift&cancelled=eq.false&select=id,author,actor,day,qty,overtime,amount,approved",
      ),
      read<Award>("awards", filter),
    ]);
    if (!m) return <Smart href="/arp/quyet-toan">Chọn lại dự án</Smart>;
    const people = new Map<string, Person>();
    const person = (id: string, name: string, profile: boolean) => ({
      id,
      name,
      profile,
      shifts: 0,
      hours: 0,
      ot: 0,
      cost: 0,
      pending: 0,
    });
    for (const r of rates) people.set(r.id, person(r.id, r.name, true));
    for (const e of shifts) {
      const p = people.get(e.author) || person(e.author, e.actor, false);
      if (e.approved) {
        p.hours += e.qty;
        p.ot += e.overtime;
        p.shifts++;
        p.cost += e.amount;
      } else p.pending++;
      people.set(p.id, p);
    }
    const team = [...people.values()].sort(
      (a, b) => b.hours - a.hours || a.name.localeCompare(b.name, "vi"),
    );
    const ordered = awards.sort((a, b) =>
      b.created_at.localeCompare(a.created_at),
    );
    return (
      <Plan
        key={
          job +
          "-" +
          awards.length +
          "-" +
          awards.filter((a) => a.voided).length
        }
        m={m}
        team={team}
        awards={ordered}
        today={today}
        token={crypto.randomUUID()}
      />
    );
  } catch {
    return (
      <section role="alert">
        Chưa đọc được báo cáo. Kiểm tra kết nối và việc cài đặt arp-v10.sql.
      </section>
    );
  }
}
