import '../blog.css';
import { cache } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { blogUrl, fallbackBlogImage, findBlogPost, type BlogImage } from '../../../../lib/blog';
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
    openGraph:{type:'article',url,title:post.title,description:post.description,modifiedTime:post.updated_at,images:[new URL(post.images[0]?.url || fallbackBlogImage,blogUrl).href]},
  };
}

export default async function BlogArticle({params}: Props) {
  const post = await getPost((await params).slug);
  if (!post) notFound();
  const cover = post.images[0];
  const placed = new Set<number>();
  const photo = (image: BlogImage, key: string | number) => <figure key={key}>
    <img src={image.url} alt={image.alt} loading={key === 'cover' ? 'eager' : 'lazy'}/>
    {image.alt && <figcaption>{image.alt}</figcaption>}
  </figure>;
  const content = post.body.split(/\r?\n/).map((line,index) => {
    const marker = line.trim().match(/^\[ẢNH (\d+)\]$/iu);
    if (marker) {
      const position = Number(marker[1])-1;
      if (position < 1 || !post.images[position] || placed.has(position)) return null;
      placed.add(position);
      return photo(post.images[position],index);
    }
    if (line.startsWith('### ')) return <h3 key={index}>{line.slice(4)}</h3>;
    if (line.startsWith('## ')) return <h2 key={index}>{line.slice(3)}</h2>;
    return line.trim() ? <p key={index}>{line}</p> : null;
  });
  return <section className="cc-blog" lang="vi"><article className="wrap cc-blog-article">
    <Link className="cc-blog-back" href="/blog">Blog Color C</Link>
    <h1>{post.title}</h1>
    <p className="cc-blog-deck">{post.description}</p>
    {photo(cover ?? {url:fallbackBlogImage,alt:''},'cover')}
    {content}
    {post.images.map((image,index)=>index > 0 && !placed.has(index) ? photo(image,image.url) : null)}
    <div className="cc-blog-cta"><p><Link href="/dich-vu">Xem dịch vụ của Color C</Link></p>
    <Link className="button" href={quoteUrl()}>Nhận tư vấn và báo giá</Link></div>
  </article></section>;
}
