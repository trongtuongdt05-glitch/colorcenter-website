'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { currentAdmin } from '../../../lib/admin-auth';
import { mutation, records } from '../../../lib/supabase';

const schema = z.object({
  id:z.string().uuid().or(z.literal('')),
  version:z.string().datetime({offset:true}).or(z.literal('')),
  slug:z.string().trim().max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title:z.string().trim().min(5).max(120),
  description:z.string().trim().min(10).max(250),
  keyword:z.string().trim().min(2).max(100),
  body:z.string().trim().min(20).max(50000),
  images:z.array(z.object({
    url:z.string().regex(/^\/(?:api\/media|media)\/[a-z0-9-]+\.(?:jpg|jpeg|png|webp)$/i),
    alt:z.string().trim().max(180),
  })).max(10),
  published:z.enum(['draft','publish']),
});

export async function saveBlogPost(_: string, form: FormData): Promise<string> {
  if (!await currentAdmin()) return 'Phiên đăng nhập đã hết hạn. Vui lòng vào lại Cpanel.';
  let images: unknown;
  try { images = JSON.parse(String(form.get('images') ?? '[]')); }
  catch { return 'Danh sách ảnh không hợp lệ.'; }
  const result = schema.safeParse({...Object.fromEntries(form),images});
  if (!result.success) return 'Kiểm tra tiêu đề, đường dẫn, từ khóa, mô tả và nội dung.';
  const {id, version, published, ...fields} = result.data;
  const query = new URLSearchParams({id:`eq.${id}`,updated_at:`eq.${version}`});
  const data = {...fields,published:published === 'publish',updated_at:new Date().toISOString()};
  try {
    const saved = await records(id ? `blog_posts?${query}` : 'blog_posts',
      mutation(id ? 'PATCH' : 'POST',data,'return=representation'));
    if (!saved.length) return 'Bài đã thay đổi ở phiên khác. Mở lại bài trước khi lưu.';
  } catch (error) {
    if (error instanceof Error && error.message.endsWith('HTTP 409')) return 'Đường dẫn này đã được sử dụng. Chọn đường dẫn khác.';
    return 'Chưa lưu được bài. Kiểm tra kết nối Supabase và cấu hình bảng blog.';
  }
  redirect('/cpanel/blog');
}

export async function deleteBlogPost(_: string, form: FormData): Promise<string> {
  if (!await currentAdmin()) return 'Phiên đăng nhập đã hết hạn.';
  const target = schema.pick({id:true,version:true}).safeParse(Object.fromEntries(form));
  if (!target.success || !target.data.id || !target.data.version) return 'Không xác định được bài cần xóa.';
  const query = new URLSearchParams({id:`eq.${target.data.id}`,updated_at:`eq.${target.data.version}`});
  try {
    const deleted = await records(`blog_posts?${query}`,{method:'DELETE',headers:{Prefer:'return=representation'}});
    if (!deleted.length) return 'Bài đã thay đổi. Hãy mở lại trước khi xóa.';
  } catch {
    return 'Chưa xóa được bài. Kiểm tra quyền DELETE trong supabase/blog.sql.';
  }
  redirect('/cpanel/blog');
}
