import { databaseConfigured, records } from './supabase';

export const blogUrl = 'https://www.colorcenter.com.vn/blog';
export type BlogImage = {url: string; alt: string};
export const fallbackBlogImage = "/media/dich-vu-bien-quang-cao.webp";
export type BlogPost = {
  id: string; slug: string; title: string; description: string;
  keyword: string; body: string; images: BlogImage[]; published: boolean; updated_at: string;
};
export type BlogSummary = Omit<BlogPost, 'body'>;
const summaryFields = 'id,slug,title,description,keyword,published,updated_at,images';

export function listBlogPosts(publicOnly: boolean) {
  if (!databaseConfigured()) return Promise.resolve([]);
  const filter = publicOnly ? '&published=eq.true' : '';
  return records<BlogSummary>(`blog_posts?select=${summaryFields}&order=updated_at.desc,id.desc${filter}`);
}

export async function findBlogPost(slug: string, publicOnly: boolean) {
  if (!databaseConfigured() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return undefined;
  const filter = publicOnly ? '&published=eq.true' : '';
  const [post] = await records<BlogPost>(`blog_posts?slug=eq.${slug}${filter}&limit=1`);
  return post;
}
