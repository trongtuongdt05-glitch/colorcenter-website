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
  published:z.enum(['draft','publish']),
});

export async function saveBlogPost(_: string, form: FormData): Promise<string> {
  if (!await currentAdmin()) return 'Phiên đăng nhập đã hết hạn. Vui lòng vào lại Cpanel.';
  const result = schema.safeParse(Object.fromEntries(form));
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
