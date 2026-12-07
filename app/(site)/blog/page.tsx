import './blog.css';
import type { Metadata } from 'next';
import Link from 'next/link';
import { blogUrl, fallbackBlogImage, listBlogPosts } from '../../../lib/blog';

const description = 'Kinh nghiệm làm biển quảng cáo, chọn vật liệu và thi công biển hiệu tại Sài Gòn từ Color C.';
export const metadata: Metadata = {title:'Blog Color C | Biển quảng cáo và thi công biển hiệu', description, alternates:{canonical:blogUrl}};

export default async function BlogPage() {
  const posts = await listBlogPosts(true);
  return <section className="cc-blog" lang="vi"><div className="wrap">
    <header className="cc-blog-header"><h1>Blog Color C</h1><p>{description}</p></header>
    {posts.length === 0 ? <p>Color C đang chuẩn bị bài viết.</p> :
      <div className="cc-blog-grid">{posts.map(post => <Link className="cc-blog-card" key={post.id} href={`/blog/${post.slug}`}>
        <img src={post.images[0]?.url || fallbackBlogImage} alt="" loading="lazy"/>
        <div className="cc-blog-card-body">
          <span className="cc-blog-topic">{post.keyword}</span>
          <h2>{post.title}</h2>
          <p>{post.description}</p>
        </div>
      </Link>)}</div>}
  </div></section>;
}
