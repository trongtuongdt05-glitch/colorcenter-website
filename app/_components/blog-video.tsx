export function youtubeVideo(address: string) {
  try {
    const url = new URL(address);
    if (!['https:', 'http:'].includes(url.protocol)) return null;
    const host = url.hostname.toLowerCase();
    const path = url.pathname.split('/').filter(Boolean);
    const short = path[0] === 'shorts';
    let id: string | null = null;
    if (host === 'youtu.be') id = path[0];
    else if (['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(host)) {
      if (path[0] === 'watch') id = url.searchParams.get('v');
      else if (['shorts','embed','live'].includes(path[0])) id = path[1];
    }
    return id && /^[\w-]{11}$/.test(id) ? {id,short} : null;
  } catch { return null; }
}

export function BlogVideo({address,title}: {address:string;title:string}) {
  const video = youtubeVideo(address);
  if (!video) return null;
  return <iframe title={title} src={'https://www.youtube-nocookie.com/embed/'+video.id}
    loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen
    referrerPolicy="strict-origin-when-cross-origin"
    style={{display:'block',width:'100%',maxWidth:video.short?'350px':'800px',aspectRatio:video.short?'9 / 16':'16 / 9',height:'auto',border:0,borderRadius:12,marginBlock:12}}/>;
}
