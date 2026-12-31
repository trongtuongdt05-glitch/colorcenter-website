"use server";
import { currentCrmUser } from "../../lib/crm-auth";
import { supabase, mutation } from "../../lib/supabase";
import { revalidatePath } from "next/cache";
import { z } from "zod";
const id = z.string().uuid(),
  money = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const schema = z.object({
  op: z.enum(["post", "void"]),
  project: id,
  batch: id,
  note: z.string().trim().min(1).max(240),
  day: z
    .string()
    .regex(/^20\d\d-\d\d-\d\d$/)
    .optional(),
  basis: money.optional(),
  reserve: money.optional(),
  rows: z
    .array(
      z.object({
        employee: id,
        duty: z.enum(["crew", "lead", "other"]),
        gross: money.positive(),
        method: z.enum(["none", "fixed", "percent"]),
        input: z.number().nonnegative().finite(),
      }),
    )
    .max(100)
    .optional(),
});
export async function awardAction(data: unknown) {
  const u = await currentCrmUser();
  if (u?.role !== "senior") return "Chỉ quản lý cấp cao được ghi nhận.";
  const checked = schema.safeParse(data);
  if (!checked.success) return "Kiểm tra nhân viên, số tiền và lý do.";
  try {
    const r = await supabase(
      "/rest/v1/rpc/arp_allocate",
      mutation("POST", { payload: { ...checked.data, actor: u.id } }),
    );
    if (!r.ok) {
      const msg = String((await r.json().catch(() => null))?.message || "");
      if (msg.includes("locked"))
        return "Kỳ lương đã khóa. Không thể thay đổi.";
      if (
        msg.includes("duplicate") ||
        msg.includes("refresh") ||
        msg.includes("stale")
      )
        return "Dữ liệu đã thay đổi. Tải lại và kiểm tra lịch sử trước khi tiếp tục.";
      return "Chưa ghi nhận. Kiểm tra số tiền, ca duyệt, hồ sơ và kỳ lương.";
    }
    revalidatePath("/arp", "layout");
    return "";
  } catch {
    return "Chưa xác nhận kết quả. Tải lại để kiểm tra lịch sử trước khi thử lại.";
  }
}
