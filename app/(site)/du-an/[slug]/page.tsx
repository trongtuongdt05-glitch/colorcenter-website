import { notFound, permanentRedirect } from 'next/navigation';
import { getContent } from '../../../../lib/colorcenter-server';
import { publicEntries, slugify } from '../../../../lib/site-navigation';
import '../portfolio.css';
import { PageHeading, QuoteBanner } from '../../sections';

type Props = {params: Promise<{slug: string}>};

export async function generateMetadata({params}: Props) {
  const {slug} = await params;
  const {data} = await getContent();
  const item = publicEntries(data.projects).find(entry => entry.slug === slug);
  return item ? {title: `${item.title} | ${data.name}`, description: item.description} : {};
}

export default async function ProjectDetail({params}: Props) {
  const {slug} = await params;
  const {data} = await getContent();
  const item = publicEntries(data.projects).find(entry => entry.slug === slug);
  if (!item && slug === 'thi-cong-cho-medical-gym' && publicEntries(data.projects).some(entry => entry.slug === 'medical-gym')) permanentRedirect('/du-an/medical-gym');
  if (!item) notFound();
  const service = data.services.find(entry => entry.visible && entry.title === item.category);
  const projectName = slugify(item.title);
  const youtubeShort = ['thi-cong-cho-con-cung', 'con-cung'].includes(projectName)
    ? 'https://www.youtube.com/shorts/ttwRHlltLxM'
    : undefined;
  const photos = [...new Set([item.image, ...(item.images ?? [])].filter(Boolean))];
  const featuredPhotos = photos.slice(0, 4);
  const gallery = photos.slice(4);
  return <>
    <PageHeading title={item.title} parent={{title:'Dự án', href:'/du-an'}}/>
    <section className="section"><div className={`wrap detail-layout${featuredPhotos.length ? ' has-image' : ''}`}>
      <div className="portfolio-details"><p className="kicker">{item.category}</p>
        {item.brandDescription && <><h2>Về thương hiệu</h2><p className="preserve-lines">{item.brandDescription}</p></>}
        <h2>Hạng mục dự án</h2><p className="preserve-lines">{item.description}</p>
      </div>
      {featuredPhotos.length === 1 && <img className={item.category === 'Dự án mẫu' ? 'sample-project-image' : undefined} src={featuredPhotos[0]} alt={item.title}/>}
      {featuredPhotos.length > 1 && <div className="project-photo-mosaic" style={{gridTemplateRows: `repeat(${featuredPhotos.length - 1}, minmax(0, 1fr))`}}>
        {featuredPhotos.map((image,index) => <a key={image} href={image} target="_blank" rel="noopener noreferrer">
          <img src={image} alt={`${item.title} · Xem ảnh ${index + 1} ở kích thước đầy đủ`} loading={index ? 'lazy' : 'eager'}/>
        </a>)}
      </div>}
    </div></section>
    {gallery.length > 0 && <section className="section work"><div className="wrap">
      <h2>Hình ảnh dự án</h2>
      <div className="project-photo-grid">{gallery.map((image,index) => <figure key={image}>
        <img src={image} alt={`${item.title} · ảnh ${index + 5}`} loading="lazy"/>
      </figure>)}</div>
    </div></section>}
    {(youtubeShort || !!item.videos?.length) && <section className="section work"><div className="wrap">
      <h2>Video dự án</h2>
      {youtubeShort && <p><a className="button" href={youtubeShort} target="_blank" rel="noopener noreferrer">
        Xem clip in bạt UV trên YouTube
      </a></p>}
      {!!item.videos?.length && <div className="portfolio-videos">{[...new Set(item.videos)].map((video,index) =>
        <video key={video} src={video} controls playsInline preload="none" aria-label={`${item.title} · video ${index + 1}`}/>)}</div>}
    </div></section>}
    <QuoteBanner service={service?.title}/>
  </>;
}
