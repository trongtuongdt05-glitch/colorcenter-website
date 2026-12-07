import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect, notFound } from 'next/navigation';
import { currentAdmin } from '../../../lib/admin-auth';
import { findBlogPost, listBlogPosts } from '../../../lib/blog';
import { BlogEditor } from './editor';
import '../../_components/admin-workspace.css';

export const dynamic = "force-dynamic";
export const metadata: Metadata = {title:'Viết blog chuẩn SEO | Color C',robots:{index:false,follow:false}};

export default async function BlogAdmin({searchParams}: {searchParams:Promise<{bai?:string}>}) {
  if (!await currentAdmin()) redirect('/cpanel');
  const {bai} = await searchParams;
  const data = await Promise.all([listBlogPosts(false), bai ? findBlogPost(bai,false) : undefined]).catch(() => null);
  if (data && bai && !data[1]) notFound();
  return <main className="admin workspace-shell"><div className="admin-content">
    <p><Link href="/cpanel">Về Cpanel</Link> · <Link href="/blog">Xem Blog Color C</Link></p>
    <h1>Viết blog chuẩn SEO</h1>
    {data ? <>
      <section className="admin-panel"><h2>Bài viết</h2>
        <Link href="/cpanel/blog">Soạn bài mới</Link>
        <ul>{data[0].map(post => <li key={post.id}>
          <Link href={`/cpanel/blog?bai=${post.slug}`}>{post.title}</Link>
          {' · '}{post.published ? 'Đã đăng' : 'Bản nháp'}
        </li>)}</ul>
      </section>
      <BlogEditor key={bai ?? 'new'} post={data[1]}/>
    </> : <p role="alert">Chưa tải được danh sách bài. Kiểm tra kết nối Supabase và chạy tệp supabase/blog.sql khi cài đặt lần đầu.</p>}
  </div></main>;
}
