import { z } from 'zod';
import { defaults, projectLimit, siteSchema, type SiteContent } from './colorcenter';
import { currentAdmin } from './admin-auth';
import { databaseConfigured, records } from './supabase';

import { portfolioProjects } from './project-portfolio';
import { slugify } from './site-navigation';

function mergePortfolio(existing: SiteContent['projects']) {
  const remaining = [...existing];
  const imported = portfolioProjects.map(project => {
    const key = slugify(project.title);
    const index = remaining.findIndex(item => {
      const current = slugify(item.title);
      return current === key || (key === 'medical-gym' && current === 'thi-cong-cho-medical-gym');
    });
    if (index < 0) return project;
    const [current] = remaining.splice(index, 1);
    if (current.category === 'Dự án mẫu') return {...project, visible:current.visible};
    return {...project, ...current, image:current.image || project.image,
      brandDescription:current.brandDescription ?? project.brandDescription};
  });
  if (imported.length + remaining.length <= projectLimit) return [...imported, ...remaining];
  const existingProjects = imported.filter(item => existing.some(current => slugify(current.title) === slugify(item.title) ||
    (slugify(item.title) === 'medical-gym' && slugify(current.title) === 'thi-cong-cho-medical-gym')));
  const additions = imported.filter(item => !existingProjects.includes(item));
  return [...existingProjects, ...remaining, ...additions.slice(0, projectLimit - existing.length)];
}

const storedContentSchema = siteSchema.extend({orangePalette:z.literal(true).optional(), servicePhotosUpdated:z.literal(true).optional(), portfolioUpdated:z.literal(true).optional(), bannerPhotosUpdated:z.literal(true).optional()});

export async function getContent() {
  if (!databaseConfigured()) return {data:defaults,revision:0};
  const [row] = await records<{body:unknown; revision:number}>('site_content?id=eq.1&select=body,revision');
  if (!row) return {data:defaults,revision:0};
  const {orangePalette,servicePhotosUpdated,portfolioUpdated,bannerPhotosUpdated,...data} = storedContentSchema.parse(row.body);
  const services = servicePhotosUpdated ? data.services : data.services.map(item => {
    const originalImage = item.title === 'Đèn LED & Neon' ? '/media/neon.jpg' : '';
    const updatedImage = defaults.services.find(service => service.title === item.title)?.image;
    return updatedImage && item.image === originalImage ? {...item,image:updatedImage} : item;
  });
  const banner = bannerPhotosUpdated ? {} : {hero:defaults.hero, heroTwo:defaults.heroTwo, heroThree:defaults.heroThree};
  return {data:{...data,...banner,services,projects:portfolioUpdated ? data.projects : mergePortfolio(data.projects),accent:orangePalette?data.accent:defaults.accent},revision:row.revision};
}

export const isAdmin = async () => Boolean(await currentAdmin());

export function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  const site = request.headers.get('sec-fetch-site');
  return site === 'same-origin' || (!site && origin === new URL(request.url).origin);
}

export type Lead = {id:string; name:string; phone:string; service:string; message:string; created:number; status:string};
