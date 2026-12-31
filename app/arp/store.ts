import { records } from "../../lib/supabase";
import type { Quote } from "./math";
export type Contact = {
  id: string;
  kind: string;
  name: string;
  phone: string;
  address: string;
};
export type Project = {
  id: string;
  code: number;
  title: string;
  customer: string;
  address: string;
  due: string;
};
export type Item = { id: string; name: string; unit: string; minimum: number };
export type Entry = {
  clock_in?: string;
  clock_out?: string;
  pause_minutes?: number;
  ot_minutes?: number;
  cancelled: boolean;
  author: string;
  revision: number;
  approved: boolean;
  overtime: number;
  rate: number;
  ot_rate: number;
  allowance: number;
  id: string;
  kind: string;
  project: string;
  actor: string;
  amount: number;
  qty: number;
  item: string;
  supplier: string;
  note: string;
  day: string;
  quote: number;
  created_at: string;
};
export async function read<T>(table: string, filter = "") {
  const out: T[] = [];
  for (let offset = 0; ; offset += 200) {
    const batch = await records<T>(
      "arp_" + table + "?order=id.asc&limit=200&offset=" + offset + filter,
    );
    out.push(...batch);
    if (batch.length < 200) return out;
  }
}
export async function load(staff: string) {
  const [projects, contacts, items, entries, quotes] = await Promise.all([
    read<Project>("projects", staff ? "&select=id,code,title" : ""),
    staff ? [] : read<Contact>("contacts"),
    staff ? [] : read<Item>("items"),
    read<Entry>(
      "events",
      "&cancelled=eq.false" +
        (staff ? "&kind=eq.shift&author=eq." + staff : ""),
    ),
    staff ? [] : read<Quote>("quotes"),
  ]);
  return {
    projects: projects.sort((a, b) => b.code - a.code),
    contacts,
    items,
    entries: entries
      .filter(
        (e) =>
          !e.cancelled &&
          (!staff || (e.kind === "shift" && e.author === staff)),
      )
      .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    quotes: quotes.reverse(),
  };
}

export async function loadCalendar(
  staff: string,
  month: string,
): ReturnType<typeof load> {
  const next = new Date(month + "-01T00:00Z");
  next.setUTCMonth(next.getUTCMonth() + 1);
  const [projects, rows] = await Promise.all([
    read<Project>("projects", "&select=id,title"),
    read<Entry>(
      "events",
      "&select=id,author,actor,project,day,qty,overtime,approved,clock_in,clock_out,pause_minutes,note,kind,cancelled&kind=eq.shift&cancelled=eq.false&day=gte." +
        month +
        "-01&day=lt." +
        next.toISOString().slice(0, 10) +
        (staff ? "&author=eq." + staff : ""),
    ),
  ]);
  const entries = rows.filter(
    (e) =>
      e.kind === "shift" &&
      !e.cancelled &&
      e.day.startsWith(month) &&
      (!staff || e.author === staff),
  );
  return { projects, entries, contacts: [], items: [], quotes: [] };
}
export async function loadSection(
  tab: string,
  staff: string,
  month: string,
  day?: string,
): ReturnType<typeof load> {
  if (["item", "stockin", "stockout"].includes(tab)) {
    const [projects, contacts, items, entries] = await Promise.all([
      read<Project>("projects", "&select=id,code,title"),
      read<Contact>("contacts", "&kind=eq.supplier&select=id,name,kind"),
      read<Item>("items"),
      read<Entry>("events", "&cancelled=eq.false&kind=in.(stockin,stockout)"),
    ]);
    return {
      projects: projects.sort((a, b) => b.code - a.code),
      contacts,
      items,
      quotes: [],
      entries: entries
        .filter((e) => !e.cancelled && ["stockin", "stockout"].includes(e.kind))
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    };
  }
  const payroll = tab === "pay" || tab === "times",
    shift = tab === "shift",
    report = tab === "report";
  const date = new Date(month + "-01T00:00Z");
  date.setUTCMonth(date.getUTCMonth() + 1);
  const range =
    payroll || report
      ? "&day=gte." + month + "-01&day=lt." + date.toISOString().slice(0, 10)
      : shift && day && /^20\d\d-\d\d-\d\d$/.test(day)
        ? "&day=eq." + day
        : "";
  const [projects, events] = await Promise.all([
    ["production", "tasks", "audit", "shift", "report"].includes(tab)
      ? read<Project>("projects", staff ? "&select=id,code,title" : "")
      : [],
    payroll || shift || report
      ? read<Entry>(
          "events",
          "&cancelled=eq.false" +
            range +
            (report ? "" : "&kind=eq.shift") +
            (staff ? "&author=eq." + staff : ""),
        )
      : [],
  ]);
  return {
    projects: projects.sort((a, b) => b.code - a.code),
    contacts: [],
    items: [],
    quotes: [],
    entries: events
      .filter(
        (e) =>
          !e.cancelled &&
          (report || e.kind === "shift") &&
          (!staff || e.author === staff) &&
          (!(report || payroll) || e.day.startsWith(month)) &&
          (!shift || !day || e.day === day),
      )
      .sort((a, b) => b.created_at.localeCompare(a.created_at)),
  };
}
