import type { MetadataRoute } from 'next';
import { blogUrl } from '../lib/blog';

export default function robots(): MetadataRoute.Robots {
  return {
    rules:{userAgent:'*',allow:'/',disallow:['/cpanel','/crm','/api/']},
    sitemap:new URL('/sitemap.xml',blogUrl).href,
  };
}
