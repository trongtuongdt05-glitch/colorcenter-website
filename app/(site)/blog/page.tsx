import type { Metadata } from 'next';
import Link from 'next/link';
import { blogUrl, listBlogPosts } from '../../../lib/blog';

const description = 'Kinh nghiệm làm biển quảng cáo, chọn vật liệu và thi công biển hiệu tại Sài Gòn từ Color C.';
export const metadata: Metadata = {title:'Blog Color C | Biển quảng cáo và thi công biển hiệu', description, alternates:{canonical:blogUrl}};

export default async function BlogPage() {
  const posts = await listBlogPosts(true);
  return <section className="section paper" lang="vi"><div className="wrap">
    <h1>Blog Color C</h1><p>{description}</p>
    {posts.length === 0 ? <p>Color C đang chuẩn bị bài viết.</p> :
      <ul>{posts.map(post => <li key={post.id}>
        <h2><Link href={`/blog/${post.slug}`}>{post.title}</Link></h2>
        <p>{post.description}</p>
      </li>)}</ul>}
  </div></section>;
}
