
import { currentCrmUser } from "../../../lib/crm-auth";
import { supabase, records, mutation } from "../../../lib/supabase";
import { sameOrigin } from "../../../lib/colorcenter-server";
import { z } from "zod";
const path = "/storage/v1/object/colorc-arp-private/";
export async function POST(req: Request) {
  const u = await currentCrmUser();
  if (!sameOrigin(req) || !u || u.role === "staff")
    return new Response(null, { status: 403 });
  let project = "";
  function finish(key: string) {
    return new Response(null,{status:303,headers:{Location:"/arp?tab=docs&job="+project+"&"+key+"=1"}});
  }
  try {
    if (Number(req.headers.get("content-length")) > 4200000)
      return finish("fileError");
    const form = await req.formData();
    const val = (key: string) =>
      z.string().trim().min(1).max(220).parse(form.get(key));
    project = z.string().uuid().parse(val("project"));
    const id = crypto.randomUUID(),
      title = val("title"),
      category = val("category");
    const file = form.get("file"),
      link = String(form.get("link") || "").trim();
    const upload = file instanceof File && file.size > 0;
    if (
      upload === !!link ||
      (link && (new URL(link).protocol !== "https:" || link.length > 2048))
    )
      return finish("fileError");
    if (!(await records("arp_projects?select=id&id=eq." + project)).length)
      return finish("fileError");
    if (upload) {
      if (file.size > 4000000) return finish("fileError");
      const sig = Buffer.from(await file.slice(0, 8).arrayBuffer()).toString(
        "hex",
      );
      const mime = sig.startsWith("255044462d")
        ? "application/pdf"
        : sig.startsWith("ffd8ff")
          ? "image/jpeg"
          : sig === "89504e470d0a1a0a"
            ? "image/png"
            : "";
      if (!mime || file.type !== mime) return finish("fileError");
      const res = await supabase(path + id, {
        method: "POST",
        body: file,
        headers: { "Content-Type": mime },
      });
      if (!res.ok) return finish("fileError");
    }
    await records(
      "arp_documents",
      mutation("POST", {
        id,
        title,
        category,
        project,
        link: link || null,
        filename: upload ? file.name.slice(0, 250) : null,
        actor: u.name,
        author: u.id,
      }),
    );
    return finish("ok");
  } catch {
    return finish("fileError");
  }
}
export async function GET(req: Request) {
  const u = await currentCrmUser();
  if (!u || u.role === "staff") return new Response(null, { status: 403 });
  const key = z
    .string()
    .uuid()
    .safeParse(new URL(req.url).searchParams.get("id"));
  if (!key.success) return new Response(null, { status: 400 });
  const [d] = await records<{ filename: string }>(
    "arp_documents?select=filename&archived=eq.false&id=eq." + key.data,
  );
  if (!d?.filename) return new Response(null, { status: 404 });
  const res = await supabase(path + key.data);
  if (!res.ok) return new Response(null, { status: 404 });
  return new Response(res.body, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Cache-Control": "private,no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition":
        "attachment; filename*=UTF-8''" +
        encodeURIComponent(d.filename).replace(/'/g, "%27"),
    },
  });
}
