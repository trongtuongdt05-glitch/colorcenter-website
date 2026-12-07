import { cache } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { blogUrl, findBlogPost } from '../../../../lib/blog';
import { quoteUrl } from '../../../../lib/site-navigation';

type Props = {params: Promise<{slug: string}>};
const getPost = cache((slug: string) => findBlogPost(slug, true));

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (!post) return {robots:{index:false,follow:false}};
  const url = `${blogUrl}/${post.slug}`;
  return {
    title:`${post.title} | Color C`, description:post.description,
    alternates:{canonical:url},
    openGraph:{type:'article',url,title:post.title,description:post.description,modifiedTime:post.updated_at},
  };
}

export default async function BlogArticle({params}: Props) {
  const post = await getPost((await params).slug);
  if (!post) notFound();
  return <section className="section paper" lang="vi"><article className="wrap" style={{maxWidth:'800px',overflowWrap:'anywhere'}}>
    <Link href="/blog">Blog Color C</Link>
    <h1>{post.title}</h1>
    <p>{post.description}</p>
    {post.body.split(/\r?\n/).map((line, index) => {
      if (line.startsWith('### ')) return <h3 key={index}>{line.slice(4)}</h3>;
      if (line.startsWith('## ')) return <h2 key={index}>{line.slice(3)}</h2>;
      return line.trim() ? <p key={index}>{line}</p> : null;
    })}
    <p><Link href="/dich-vu">Xem dịch vụ của Color C</Link></p>
    <Link className="button" href={quoteUrl()}>Nhận tư vấn và báo giá</Link>
  </article></section>;
}
