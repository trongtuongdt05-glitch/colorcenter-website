import './blog.css';
import type { Metadata } from 'next';
import Link from 'next/link';
import { blogUrl, fallbackBlogImage, listBlogPosts, type BlogSummary } from '../../../lib/blog';

const description = 'Kinh nghiệm làm biển quảng cáo, chọn vật liệu và thi công biển hiệu tại Sài Gòn từ Color C.';
const postsPerPage = 9;
const dateFormat = new Intl.DateTimeFormat('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Asia/Ho_Chi_Minh'});
const pageUrl = (page: number) => page === 1 ? '/blog' : `/blog?trang=${page}`;

type Props = {searchParams: Promise<{trang?:string|string[]}>};

function pageNumber(value?: string|string[]) {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return 1;
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : 1;
}

export async function generateMetadata({searchParams}: Props): Promise<Metadata> {
  const page = pageNumber((await searchParams).trang);
  const suffix = page > 1 ? ` – Trang ${page}` : '';
  return {title:`Blog Color C | Biển quảng cáo và thi công biển hiệu${suffix}`,description,
    alternates:{canonical:page === 1 ? blogUrl : `${blogUrl}?trang=${page}`}};
}

function PostCard({post,featured = false}: {post:BlogSummary;featured?:boolean}) {
  const cover = post.images[0];
  const updated = new Date(post.updated_at);
  const Heading = featured ? 'h2' : 'h3';
  return <article>
    <Link className={featured ? 'cc-blog-card cc-blog-featured' : 'cc-blog-card'} href={`/blog/${post.slug}`}>
      <div className="cc-blog-card-media">
        <img src={cover?.url || fallbackBlogImage} alt={cover?.alt ?? ''} loading={featured ? 'eager' : 'lazy'}/>
      </div>
      <div className="cc-blog-card-body">
        <div className="cc-blog-meta">
          {post.keyword && <span className="cc-blog-topic">{post.keyword}</span>}
          {Number.isFinite(updated.getTime()) && <time dateTime={updated.toISOString()}>Cập nhật {dateFormat.format(updated)}</time>}
        </div>
        <Heading>{post.title}</Heading>
        <p>{post.description}</p>
        <span className="cc-blog-read">Đọc bài viết</span>
      </div>
    </Link>
  </article>;
}

export default async function BlogPage({searchParams}: Props) {
  const posts = await listBlogPosts(true);
  const page = pageNumber((await searchParams).trang);
  const pageCount = Math.max(1,Math.ceil(Math.max(0,posts.length-1)/postsPerPage));
  const featured = page === 1 ? posts[0] : undefined;
  const offset = 1+(page-1)*postsPerPage;
  const articles = posts.slice(offset,offset+postsPerPage);

  return <section className="cc-blog cc-blog-index" lang="vi">
    <header className="cc-blog-intro"><div className="wrap">
      <nav className="breadcrumb" aria-label="Đường dẫn trang"><Link href="/">Trang chủ</Link><span aria-hidden="true">/</span><span aria-current="page">Blog</span></nav>
      <h1>Blog Color C</h1><p>{description}</p>
    </div></header>
    <div className="wrap cc-blog-index-content">
      {featured && <PostCard post={featured} featured/>}
      {articles.length > 0 && <section aria-labelledby="cc-blog-recent">
        <h2 id="cc-blog-recent" className="cc-blog-list-title">Các bài viết khác</h2>
        <div className="cc-blog-grid">{articles.map(post => <PostCard key={post.id} post={post}/>)}</div>
      </section>}
      {posts.length === 0 && <p>Color C đang chuẩn bị bài viết.</p>}
      {page > pageCount ? <p>Trang này chưa có bài viết. <Link href="/blog">Về Blog Color C</Link></p> :
        pageCount > 1 && <nav className="cc-blog-pagination" aria-label="Phân trang bài viết">
          {page > 1 && <Link href={pageUrl(page-1)}>Trang trước</Link>}
          <span aria-current="page">Trang {page} / {pageCount}</span>
          {page < pageCount && <Link href={pageUrl(page+1)}>Trang sau</Link>}
        </nav>}
    </div>
  </section>;
}
