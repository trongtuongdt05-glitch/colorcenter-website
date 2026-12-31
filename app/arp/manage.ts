"use server";
import { currentCrmUser, crmUser, crmRoles } from "../../lib/crm-auth";
import { supabase, records, mutation } from "../../lib/supabase";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
export async function manage(f: FormData) {
  const u = await currentCrmUser();
  if (!u) redirect("/arp");
  const s = (k: string) => String(f.get(k) ?? "").trim();
  const op = s("op"),
    tab = encodeURIComponent(s("tab")),
    back = "/arp?tab=" + tab + "&month=" + encodeURIComponent(s("month"));
  if (u.role === "staff" && op !== "toggle") redirect("/arp");
  const uuid = (k: string) => z.string().uuid().parse(s(k)),
    title = (k: string) => z.string().min(1).max(300).parse(s(k));
  const num = (k: string) =>
    z
      .number()
      .int()
      .min(0)
      .max(1e12)
      .parse(Number(s(k)));
  try {
    const id = uuid("id");
    if (op === "stage") {
      await records(
        "arp_stages",
        mutation("POST", {
          id,
          project: uuid("project"),
          author: u.id,
          actor: u.name,
          owner_name: title("owner"),
          note: title("note"),
          stage: title("stage"),
          due: s("due"),
        }),
      );
    } else if (op === "role" && u.owner) {
      const role = z.enum(crmRoles).parse(s("role"));
      const res = await supabase("/auth/v1/admin/users/" + id);
      if (!res.ok) throw Error();
      const target = crmUser(await res.json());
      if (!target || target.owner || id === u.id) throw Error();
      const saved = await supabase("/auth/v1/admin/users/" + id, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ app_metadata: { crm_role: role } }),
      });
      if (!saved.ok) throw Error();
    } else if (op === "task") {
      await records(
        "arp_tasks",
        mutation("POST", {
          id,
          author: u.id,
          title: title("title"),
          project: uuid("project"),
          assignee: z.string().email().parse(s("email").toLowerCase()),
          starts: s("starts"),
          ends: s("ends"),
        }),
      );
    } else if (op === "toggle") {
      const params = new URLSearchParams({
        id: "eq." + id,
        done: "eq." + (s("done") === "true" ? "false" : "true"),
      });
      if (u.role === "staff")
        params.set("assignee", "eq." + u.email.toLowerCase());
      const rows = await records(
        "arp_tasks?" + params,
        mutation(
          "PATCH",
          { done: s("done") === "true", updated_by: u.id },
          "return=representation",
        ),
      );
      if (!rows.length) throw Error();
    } else if (op === "invoice") {
      const url = s("url");
      if (url && new URL(url).protocol !== "https:") throw Error();
      await records(
        "arp_invoices",
        mutation("POST", {
          id,
          author: u.id,
          day: s("day"),
          project: uuid("project"),
          direction: title("direction"),
          party: title("party"),
          number: title("number"),
          net: num("net"),
          vat: num("vat"),
          url,
        }),
      );
    } else if (
      ["edit", "approve", "cancel"].includes(op) &&
      u.role === "senior"
    ) {
      const response = await supabase(
        ["stockin", "stockout"].includes(tab)
          ? "/rest/v1/rpc/arp_stock8"
          : "/rest/v1/rpc/arp_revise",
        mutation("POST", {
          payload: {
            id,
            actor: u.id,
            person: u.name,
            revision: num("revision"),
            op,
            reason: title("reason"),
            day_rate: num("day_rate"),
            qty: z
              .number()
              .min(0)
              .max(1e6)
              .parse(Number(s("qty"))),
            allowance: num("allowance"),
            amount: num("amount"),
            note: op === "edit" ? title("note") : "",
          },
        }),
      );
      if (!response.ok) throw Error();
    } else throw Error();
  } catch {
    redirect(back + "&error=1");
  }
  revalidatePath("/arp", "layout");
  redirect(back + "&ok=1");
}
