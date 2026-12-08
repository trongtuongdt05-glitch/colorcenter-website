import type { MetadataRoute } from 'next';
import { blogUrl, listBlogPosts } from '../lib/blog';
import { getContent } from '../lib/colorcenter-server';
import { publicEntries } from '../lib/site-navigation';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = new URL(blogUrl).origin;
  const [{data},posts] = await Promise.all([getContent(),listBlogPosts(true).catch(() => [])]);
  const paths = ['/', '/blog', '/dich-vu', '/du-an', '/gioi-thieu', '/hosonangluc', '/lien-he'];
  paths.push(...publicEntries(data.services).map(item=>`/dich-vu/${item.slug}`));
  paths.push(...publicEntries(data.projects).map(item=>`/du-an/${item.slug}`));
  return [
    ...paths.map(path=>({url:origin+path})),
    ...posts.map(post=>({url:`${blogUrl}/${post.slug}`,lastModified:post.updated_at})),
  ];
}
