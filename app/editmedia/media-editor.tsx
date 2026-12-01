'use client';

import { useEffect, useRef, useState } from 'react';
import { compose, height, loadImage, renderVideo, width, type Clip, type Transition } from './composition';

import { loadSoundtrack, SoundtrackPicker } from './soundtracks';
import './soundtracks.css';
import { ImageBatch } from './image-batch';

function openVideo(url: string, signal?:AbortSignal) {
  const video = document.createElement('video');
  video.playsInline = true;
  video.preload = 'auto';
  return new Promise<HTMLVideoElement>((resolve,reject) => {
    function cleanup() {
      video.onloadeddata = video.onerror = null;
      signal?.removeEventListener('abort',abort);
    }
    function abort() {
      cleanup();
      video.removeAttribute('src');
      video.load();
      reject(signal?.reason);
    }
    if (signal?.aborted) {abort();return;}
    signal?.addEventListener('abort',abort,{once:true});
    video.onloadeddata = () => {
      cleanup();
      if (!Number.isFinite(video.duration) || video.duration <= 0) reject(new Error('Không đọc được thời lượng video.'));
      else resolve(video);
    };
    video.onerror = () => {
      cleanup();
      reject(new Error('Không mở được video. Hãy thử tệp MP4 tương thích với trình duyệt.'));
    };
    video.src = url;
  });
}

export function MediaEditor({logo,frame}: {logo:string; frame:string}) {
  const lang = 'vi';
  const [mode,setMode] = useState<'video'|'image'>('video');
  return <div lang={lang}>
    <div className="media-toolbar">
      <div className="filters" role="group" aria-label={lang === 'vi' ? 'Loại tệp' : 'Media type'}>
        <button className="pill" type="button" aria-pressed={mode==='video'} onClick={()=>setMode('video')}>Video</button>
        <button className="pill" type="button" aria-pressed={mode==='image'} onClick={()=>setMode('image')}>Ảnh</button>
      </div>
    </div>
    <div hidden={mode !== 'video'}><VideoEditor logo={logo} frame={frame} lang={lang} active={mode === 'video'}/></div>
    <div hidden={mode !== 'image'}><ImageBatch logo={logo} lang={lang}/></div>
  </div>;
}

const itemLimit = 5;
type TimelineItem = {id:string; file:File; kind:'image'|'video'; seconds:number; transition:Transition};

function VideoEditor({logo,frame,lang,active}: {logo:string;frame:string;lang:'vi'|'en';active:boolean}) {
  const [soundtrack,setSoundtrack] = useState('');
  const [musicVolume,setMusicVolume] = useState(22);
  const [keepOriginal,setKeepOriginal] = useState(true);
  const [items,setItems] = useState<TimelineItem[]>([]);
  const [ready,setReady] = useState(false);
  const [error,setError] = useState('');
  const [progress,setProgress] = useState<number>();
  const [result,setResult] = useState<{url:string; filename:string}>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const job = useRef<AbortController | null>(null);
  const prepared = useRef<{logo:HTMLImageElement; frame:HTMLImageElement} | null>(null);
  const first = items[0]?.file;
  const firstKind = items[0]?.kind;

  useEffect(() => () => job.current?.abort(), []);
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);
  useEffect(() => {
    if (!first || !logo || !frame) return;
    const controller = new AbortController();
    const url = URL.createObjectURL(first);
    let previewVideo:HTMLVideoElement|undefined;
    Promise.all([
      firstKind === 'video' ? openVideo(url,controller.signal).then(video=>{previewVideo=video;return video;}) : loadImage(url),
      loadImage(logo),
      loadImage(frame),
    ]).then(([media,logoImage,frameImage]) => {
      if (controller.signal.aborted || !canvas.current) return;
      compose(canvas.current,media,logoImage,frameImage);
      prepared.current = {logo:logoImage,frame:frameImage};
      setReady(true);
    }).catch(reason => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Không đọc được tệp.');
      controller.abort();
    });
    return () => {
      controller.abort();
      previewVideo?.removeAttribute('src');
      previewVideo?.load();
      prepared.current = null;
      URL.revokeObjectURL(url);
    };
  }, [first,firstKind,logo,frame]);

  function updateItems(next:TimelineItem[]) {
    if (next[0]?.file !== first) {
      setReady(false);
      canvas.current?.getContext('2d')?.clearRect(0,0,width,height);
    }
    setResult(undefined);
    setError('');
    setItems(next);
  }

  function moveItem(index:number, offset:number) {
    const next = [...items];
    const target = index + offset;
    [next[index],next[target]] = [next[target],next[index]];
    updateItems(next);
  }

  function patchItem(id:string, changes:Partial<Pick<TimelineItem,'seconds'|'transition'>>) {
    updateItems(items.map(item=>item.id===id ? {...item,...changes} : item));
  }

  async function exportMedia() {
    const output = canvas.current;
    const assets = prepared.current;
    if (!ready || !output || !assets || !items.length || job.current) return;
    setError('');
    setResult(undefined);
    const controller = new AbortController();
    job.current = controller;
    setProgress(0);
    let audio: AudioContext | undefined;
    const urls:string[] = [];
    const clips:Clip[] = [];
    try {
      audio = new AudioContext();
      await audio.resume();
      controller.signal.throwIfAborted();
      const volume = soundtrack ? musicVolume / 100 : 0;
      const music = volume ? await loadSoundtrack(audio,soundtrack,controller.signal) : undefined;
      for (const item of items) {
        controller.signal.throwIfAborted();
        const url = URL.createObjectURL(item.file);
        urls.push(url);
        const scene = item.kind === 'video' ? await openVideo(url,controller.signal) : await loadImage(url);
        const seconds = scene instanceof HTMLVideoElement ? scene.duration : item.seconds;
        clips.push({scene,seconds,transition:item.transition});
      }
      const recording = await renderVideo(output,clips,assets.logo,assets.frame,
        percent=>setProgress(Math.floor(percent*.9)),controller.signal,audio,{music,volume,keepOriginal});
      setProgress(90);
      const {toSocialMp4} = await import('./social-mp4');
      const blob = await toSocialMp4(recording,controller.signal,fraction=>setProgress(90+Math.min(9,Math.floor(fraction*10))));
      controller.signal.throwIfAborted();
      setResult({url:URL.createObjectURL(blob),filename:items[0].file.name.replace(/\.[^.]+$/, '') + '-colorcenter.mp4'});
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa xuất được tệp.');
    } finally {
      for (const {scene} of clips) {
        if (scene instanceof HTMLVideoElement) {scene.removeAttribute('src');scene.load();}
      }
      urls.forEach(url=>URL.revokeObjectURL(url));
      if (audio) await audio.close().catch(() => {});
      job.current = null;
      setProgress(undefined);
    }
  }

  const available = Boolean(logo && frame);
  const busy = progress !== undefined;
  const en = lang === 'en';
  const preview = en ? '9:16 preview' : 'Bản xem trước 9:16';
  return <div className="media-grid">
    <section className="media-panel" aria-label={en ? 'Video editor' : 'Trình chỉnh video'}>
      <p>{en ? 'Add a logo and frame to a vertical 9:16 video. Processing happens in your browser.' : 'Ghép logo và khung vào video dọc 9:16. Tệp nguồn xử lý ngay trong trình duyệt.'}</p>
      {!available && <p role="status"><a href="/cpanel">{en ? 'Upload the logo and frame in CPanel → Edit Media.' : 'Tải logo và khung video trong CPanel → Edit Media.'}</a></p>}
      <label>Thêm ảnh hoặc clip ({items.length}/{itemLimit})
        <input type="file" multiple accept="video/*,image/*" disabled={!available || busy || items.length >= itemLimit}
          onChange={event => {
            const files = Array.from(event.currentTarget.files ?? []);
            event.currentTarget.value = '';
            const supported = files.filter(file=>/^(image|video)\//.test(file.type));
            const additions:TimelineItem[] = supported.slice(0,itemLimit-items.length).map(file=>({
              id:crypto.randomUUID(),file,kind:file.type.startsWith('video/')?'video':'image',seconds:3,transition:'cut',
            }));
            if (additions.length) updateItems([...items,...additions]);
            if (supported.length > additions.length) setError('Chỉ thêm được tối đa 5 mục.');
            else if (supported.length < files.length) setError('Chỉ hỗ trợ tệp ảnh và video.');
          }}/>
      </label>
      {items.length > 0 && <ol className="video-timeline">{items.map((item,index)=><li key={item.id}>
        <strong>{item.file.name}</strong>
        <div className="timeline-buttons">
          <button type="button" className="plain" disabled={busy || index===0} onClick={()=>moveItem(index,-1)} aria-label={`Đưa mục ${index+1} lên`}>Lên</button>
          <button type="button" className="plain" disabled={busy || index===items.length-1} onClick={()=>moveItem(index,1)} aria-label={`Đưa mục ${index+1} xuống`}>Xuống</button>
          <button type="button" className="plain" disabled={busy} onClick={()=>updateItems(items.filter(entry=>entry.id!==item.id))}>Bỏ mục</button>
        </div>
        {item.kind === 'image' && <label>Thời lượng ảnh
          <select disabled={busy} value={item.seconds} onChange={event=>patchItem(item.id,{seconds:Number(event.target.value)})}>
            {[1,2,3,4,5,6,7,8,9,10].map(seconds=><option key={seconds} value={seconds}>{seconds} giây</option>)}
          </select>
        </label>}
        {index > 0 && <label>Chuyển cảnh vào mục này
          <select disabled={busy} value={item.transition} onChange={event=>patchItem(item.id,{transition:event.target.value as Transition})}>
            <option value="cut">Cắt thẳng</option><option value="fade">Hòa tan</option><option value="slide">Trượt ngang</option>
          </select>
        </label>}
      </li>)}</ol>}
      <SoundtrackPicker selected={soundtrack} volume={musicVolume} keepOriginal={keepOriginal} active={active} disabled={busy}
        onTrack={value=>{setSoundtrack(value);setResult(undefined);}}
        onVolume={value=>{setMusicVolume(value);setResult(undefined);}}
        onOriginal={value=>{setKeepOriginal(value);setResult(undefined);}}/>
      {busy && <><label>{en ? 'Exporting' : 'Đang xuất'} {progress}%<progress max="100" value={progress}/></label>
        <p>{en ? 'Keep this tab in the foreground until the export finishes.' : 'Giữ tab này ở phía trước cho đến khi xuất xong.'}</p>
        <button type="button" className="plain" onClick={() => job.current?.abort()}>{en ? 'Cancel export' : 'Dừng xuất'}</button>
      </>}
      {error && <p role="alert">{en ? 'Video processing did not complete. Try a supported MP4 file.' : error}</p>}
      <div className="actions">
        <button type="button" className="button" disabled={!ready || busy} onClick={exportMedia}>{en ? 'Export video' : 'Xuất MP4'}</button>
        {result && <a className="button outline" href={result.url} download={result.filename}>{en ? 'Download video' : 'Tải MP4'}</a>}
      </div>
    </section>
    <figure className="media-preview">
      {result && <video className="timeline-result" src={result.url} controls playsInline preload="metadata" aria-label="Xem video đã xuất"/>}
      <canvas hidden={!!result} ref={canvas} width={width} height={height} aria-label={preview}/>
      {!ready && <figcaption>{preview}</figcaption>}
    </figure>
  </div>;
}
