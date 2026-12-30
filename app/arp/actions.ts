"use server";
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
      const order_id = order ? z.string().uuid().parse(order) : null;
      await records(
        "arp_quotes",
        mutation("POST", {
          order_id,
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
    revalidatePath("/arp");
    return "";
  } catch {
    return "Không lưu được. Kiểm tra các dòng báo giá và cấu hình Supabase.";
  }
}
