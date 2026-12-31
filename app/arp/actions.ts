"use server";
import { clockHours } from "./clock";
import { z } from "zod";
import { currentCrmUser } from "../../lib/crm-auth";
import { records, mutation } from "../../lib/supabase";
import { totals } from "./math";
import { revalidatePath } from "next/cache";
const label = z.string().trim().min(1).max(300),
  money = z.number().int().min(0).max(1e12);
const dim = z.number().min(0).max(1e6);
const schema = z.object({
  customer: label,
  title: label,
  note: z.string().max(3000),
  vat: z.number().min(0).max(100),
  discount: money,
  percent: z.boolean(),
  lines: z
    .array(
      z.object({
        name: label,
        w: dim,
        h: dim,
        n: dim.positive(),
        unit: z.enum(["m²", "m", "Cái", "Bộ", "Gói", "Chữ", "Tấm"]),
        price: money,
      }),
    )
    .min(1)
    .max(150),
});
export async function save(
  input: unknown,
  order: string,
  id: number,
  target: string,
) {
  const u = await currentCrmUser();
  if (!u || u.role === "staff")
    return "Phiên đăng nhập hết hạn hoặc thiếu quyền.";
  try {
    if (id === 0) {
      const data = schema.parse(input);
      const { sub, off, total } = totals(data);
      if (
        off > sub ||
        (data.percent && data.discount > 100) ||
        !Number.isSafeInteger(total) ||
        data.lines.some(
          (l) =>
            (["m²", "m"].includes(l.unit) && !l.w) || (l.unit === "m²" && !l.h),
        )
      )
        return "Kiểm tra kích thước và chiết khấu.";
      const project_id = order ? z.string().uuid().parse(order) : null;
      if (project_id) {
        const [j] = await records<{
          title: string;
          arp_contacts: { name: string };
        }>("arp_projects?select=title,arp_contacts(name)&id=eq." + project_id);
        if (
          !j ||
          data.customer !== j.arp_contacts.name ||
          data.title !== j.title
        )
          return "Kiểm tra lại khách hàng và dự án.";
      }
      await records(
        "arp_quotes",
        mutation("POST", {
          project_id,
          data,
          total,
          author: u.id,
          state: target === "Chờ duyệt" ? target : "Nháp",
        }),
      );
    } else {
      const submit = target === "Chờ duyệt";
      if (
        !Number.isSafeInteger(id) ||
        (!submit &&
          (u.role !== "senior" || !["Đã duyệt", "Trả lại"].includes(target)))
      )
        return "Thiếu quyền.";
      const where = new URLSearchParams({
        id: "eq." + id,
        state: "eq." + (submit ? "Nháp" : "Chờ duyệt"),
      });
      const rows = await records(
        "arp_quotes?" + where,
        mutation(
          "PATCH",
          submit
            ? { state: target }
            : {
                state: target,
                reviewer: u.id,
                reviewed_at: new Date().toISOString(),
              },
          "return=representation",
        ),
      );
      if (!rows.length) return "Trạng thái đã thay đổi. Hãy tải lại trang.";
    }
    revalidatePath("/arp", "layout");
    return "";
  } catch {
    return "Không lưu được. Kiểm tra các dòng báo giá và cấu hình Supabase.";
  }
}

import { redirect } from "next/navigation";
import { vietnamDay } from "./format";
export async function post(f: FormData) {
  const u = await currentCrmUser();
  if (!u) redirect("/arp");
  const s = (k: string) => String(f.get(k) || "").trim();
  const kind = s("kind"),
    tab = encodeURIComponent(s("tab"));
  if (u.role === "staff" && kind !== "shift") redirect("/arp");
  const base = { id: z.string().uuid().parse(s("token")), author: u.id };
  try {
    const uuid = (k: string) => z.string().uuid().parse(s(k));
    const write = (table: string, obj: object) =>
      records("arp_" + table, mutation("POST", { ...base, ...obj }));
    const name = () => label.parse(s("name"));
    const qty = () =>
      z
        .number()
        .positive()
        .max(1e6)
        .parse(Number(s("qty")));
    if (kind === "customer" || kind === "supplier")
      await write("contacts", {
        kind,
        name: name(),
        phone: s("phone").slice(0, 40),
        address: s("address").slice(0, 400),
      });
    else if (kind === "project")
      await write("projects", {
        title: name(),
        customer: uuid("customer"),
        due: s("due"),
        address: s("address").slice(0, 400),
      });
    else if (kind === "item")
      await write("items", {
        name: label.parse([name(), s("spec")].filter(Boolean).join(" · ")),
        unit: label.parse(s("unit")),
        minimum: dim.parse(Number(s("minimum"))),
      });
    else {
      const day = s("day") || vietnamDay(new Date());
      if (day > vietnamDay(new Date())) throw Error();
      const amount = ["expense", "receipt", "stockin", "change"].includes(kind)
        ? z
            .number()
            .int()
            .min(kind === "change" ? -1e12 : 1)
            .max(1e12)
            .refine((x) => x !== 0)
            .parse(Number(s("amount")))
        : 0;
      const timed = kind === "shift" && s("mode") === "clock";
      const times = timed
        ? clockHours(
            s("start"),
            s("end"),
            Number(s("pause")),
            Number(s("ot_minutes")),
          )
        : null;
      if (timed && !times) throw Error();
      const n =
        kind === "shift"
          ? (times?.qty ?? Number(s("qty")))
          : ["stockin", "stockout"].includes(kind)
            ? qty()
            : 0;
      const overtime =
        kind === "shift" ? (times?.overtime ?? Number(s("overtime"))) : 0;
      if (
        kind === "shift" &&
        !(n >= 0 && overtime >= 0 && n + overtime > 0 && n + overtime <= 24)
      )
        throw Error();
      await write("events", {
        kind,
        day,
        amount,
        qty: n,
        overtime,
        ...(timed
          ? {
              clock_in: s("start"),
              clock_out: s("end"),
              pause_minutes: Number(s("pause")),
              ot_minutes: Number(s("ot_minutes")),
            }
          : {}),
        actor: u.name,
        note: label.parse(s("note")),
        project: kind === "stockin" ? null : uuid("project"),
        item: ["stockin", "stockout"].includes(kind) ? uuid("item") : null,
        supplier: kind === "stockin" ? uuid("supplier") : null,
        quote:
          kind === "order"
            ? z
                .number()
                .positive()
                .int()
                .parse(Number(s("quote")))
            : null,
      });
    }
  } catch {
    redirect("/arp?tab=" + tab + "&error=1");
  }
  revalidatePath("/arp", "layout");
  const context =
    ["stockout", "shift", "expense", "receipt"].includes(kind) && s("project")
      ? "&job=" + encodeURIComponent(s("project"))
      : "";
  redirect("/arp?tab=" + tab + "&ok=1" + context);
}
