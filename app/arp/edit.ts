"use server";
import { currentCrmUser } from "../../lib/crm-auth";
import { supabase, mutation } from "../../lib/supabase";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
export async function editRecord(f: FormData) {
  const user = await currentCrmUser();
  if (user?.role !== "senior") redirect("/arp");
  const s = (k: string) => String(f.get(k) || "").trim();
  const kind = z
    .enum(["customer", "supplier", "item", "project", "document"])
    .parse(s("kind"));
  const id = z.string().uuid().parse(s("id"));
  const back =
    kind === "document"
      ? "/arp?tab=docs"
      : "/arp?tab=edit&kind=" + kind + "&id=" + id;
  try {
    const label = z.string().min(1).max(300);
    const data = {
      kind,
      id,
      revision: z
        .number()
        .int()
        .nonnegative()
        .parse(Number(s("revision"))),
      actor: user.name,
      author: user.id,
      reason: label.parse(s("reason")),
      name: kind === "document" ? "" : label.parse(s("name")),
      phone: s("phone").slice(0, 40),
      address: s("address").slice(0, 400),
      minimum: z
        .number()
        .min(0)
        .max(1e6)
        .parse(Number(s("minimum"))),
      due: s("due"),
    };
    if (
      !(
        await supabase(
          "/rest/v1/rpc/arp_edit_v7",
          mutation("POST", { payload: data }),
        )
      ).ok
    )
      throw Error();
  } catch {
    redirect(back + "&stale=1");
  }
  revalidatePath("/arp", "layout");
  redirect(back + "&ok=1");
}
