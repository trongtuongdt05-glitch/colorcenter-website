"use server";
import { z } from "zod";
import { currentCrmUser, crmUser } from "../../lib/crm-auth";
import { records, mutation, supabase } from "../../lib/supabase";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { vietnamDay } from "./format";
export async function payroll(f: FormData) {
  const user = await currentCrmUser();
  if (!user || user.role !== "senior") redirect("/arp");
  const s = (k: string) => String(f.get(k) || "").trim();
  const op = s("op"),
    month = s("month"),
    tab =
      op === "rate"
        ? "team"
        : op === "supplier" || op === "voidSupplier"
          ? "payable"
          : "pay";
  const back = "/arp?tab=" + tab + "&month=" + encodeURIComponent(month);
  const uuid = (k: string) => z.string().uuid().parse(s(k)),
    label = (k: string) => z.string().min(1).max(250).parse(s(k));
  const money = (k: string, min = 0) =>
    z
      .number()
      .int()
      .min(min)
      .max(1e12)
      .parse(Number(s(k)));
  try {
    if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(month)) throw Error();
    const id = uuid("id"),
      author = user.id,
      day = s("day"),
      today = vietnamDay(new Date());
    if (op === "rate") {
      const res = await supabase("/auth/v1/admin/users/" + id);
      const account = res.ok && crmUser(await res.json());
      if (!account || account.id !== id) throw Error();
      await records(
        "arp_staff_rates?on_conflict=id",
        mutation(
          "POST",
          {
            id,
            name: label("name"),
            department: label("department"),
            rate: money("day_rate", 1) / 8,
            ot_rate: (money("day_rate", 1) * 3) / 16,
            allowance: money("allowance"),
            editor: author,
          },
          "resolution=merge-duplicates,return=minimal",
        ),
      );
    } else if (op === "period") {
      if (month > today.slice(0, 7) || s("confirm") !== "on") throw Error();
      await records(
        "arp_pay_periods",
        mutation("POST", {
          id,
          author,
          period: month + "-01",
          locked: s("locked") === "yes",
          actor: user.name,
          note: label("note"),
        }),
      );
    } else if (op === "voidChange" || op === "voidSupplier") {
      const rows = await records(
        (op === "voidChange" ? "arp_pay_changes" : "arp_supplier_payments") +
          (op === "voidChange"
            ? "?award_id=is.null&voided=eq.false&id=eq."
            : "?voided=eq.false&id=eq.") +
          id,
        mutation(
          "PATCH",
          { voided: true, void_by: author, reason: label("reason") },
          "return=representation",
        ),
      );
      if (!rows.length) throw Error();
    } else {
      if (day > today || day.slice(0, 7) !== month) throw Error();
      const base = {
        id,
        day,
        author,
        amount: money("amount", 1),
        note: label("note"),
      };
      if (op === "supplier")
        await records(
          "arp_supplier_payments",
          mutation("POST", { ...base, supplier: uuid("supplier") }),
        );
      else if (op === "change") {
        const employee = uuid("employee");
        const [profile] = await records<{ name: string }>(
          "arp_staff_rates?id=eq." + employee,
        );
        if (!profile) throw Error();
        await records(
          "arp_pay_changes",
          mutation("POST", {
            ...base,
            employee,
            employee_name: profile.name,
            ...(s("kind") === "salary_tax" ? { salary_tax: true } : {}),
            kind:
              s("kind") === "salary_tax"
                ? "deduct"
                : z
                    .enum(["extra", "bonus", "deduct", "advance"])
                    .parse(s("kind")),
          }),
        );
      } else throw Error();
    }
  } catch {
    redirect(back + "&failed=1");
  }
  revalidatePath("/arp", "layout");
  redirect(back + "&ok=1");
}
