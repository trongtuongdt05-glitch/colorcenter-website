export const width = 1080;
export const height = 1920;

export async function loadImage(url: string) {
  const image = new Image();
  if (/^https?:/i.test(url) && new URL(url).origin !== window.location.origin)
    image.crossOrigin = 'anonymous';
  image.src = url;
  await image.decode();
  return image;
}


export type Scene = HTMLVideoElement | HTMLImageElement;
export type Transition = 'cut' | 'fade' | 'slide';
export type Clip = {scene:Scene; seconds:number; transition:Transition};

export function compose(canvas: HTMLCanvasElement, source: Scene, logo: HTMLImageElement, frame?: HTMLImageElement,
  transition?: {previous:HTMLCanvasElement; type:Transition; fraction:number}) {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Trình duyệt không hỗ trợ dựng hình.');
  const [sourceWidth, sourceHeight] = source instanceof HTMLVideoElement
    ? [source.videoWidth, source.videoHeight] : [source.naturalWidth, source.naturalHeight];
  if (!sourceWidth || !sourceHeight) return;
  const scale = Math.max(width / sourceWidth, height / sourceHeight);
  const w = sourceWidth * scale;
  const h = sourceHeight * scale;
  context.clearRect(0, 0, width, height);
  context.fillStyle = '#000';
  context.fillRect(0, 0, width, height);
  context.save();
  const motion = transition?.type === 'slide' ? transition.fraction : 1;
  if (motion < 1 && transition) context.drawImage(transition.previous, -motion * width, 0);
  const x = (1 - motion) * width;
  context.beginPath();
  context.rect(x, 0, width, height);
  context.clip();
  context.drawImage(source, x + (width - w) / 2, (height - h) / 2, w, h);
  context.restore();
  if (transition?.type === 'fade') {
    context.save();
    context.globalAlpha = 1 - transition.fraction;
    context.drawImage(transition.previous, 0, 0);
    context.restore();
  }
  if (frame) context.drawImage(frame, 0, 0, width, height);
  const logoScale = Math.min(215 / logo.naturalWidth, 135 / logo.naturalHeight);
  const logoWidth = logo.naturalWidth * logoScale;
  const logoHeight = logo.naturalHeight * logoScale;
  context.drawImage(logo, width - logoWidth - 46, 54, logoWidth, logoHeight);
}

export async function renderVideo(
  canvas:HTMLCanvasElement, clips:Clip[], logo:HTMLImageElement, frame:HTMLImageElement,
  progress:(percent:number)=>void, signal:AbortSignal, audio:AudioContext,
  mix:{music?:AudioBuffer;volume:number;keepOriginal:boolean},
) {
  if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function')
    throw new Error('Hãy dùng Chrome hoặc Edge để xuất video.');
  const mimeType = ['video/mp4;codecs=avc1.420028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
    .find(type => MediaRecorder.isTypeSupported(type));
  if (!mimeType || !clips.length) throw new Error('Chưa có nội dung hoặc trình duyệt chưa hỗ trợ xuất video.');

  signal.throwIfAborted();
  const previous = document.createElement('canvas');
  previous.width = width;
  previous.height = height;
  const snapshot = previous.getContext('2d');
  if (!snapshot) throw new Error('Trình duyệt không hỗ trợ dựng hình.');
  const destination = audio.createMediaStreamDestination();
  const musicLevel = mix.music ? mix.volume * (mix.keepOriginal ? .75 : 1) : 0;
  const original = audio.createGain();
  original.gain.value = mix.keepOriginal ? 1 - musicLevel : 0;
  original.connect(destination);
  for (const {scene} of clips) {
    if (scene instanceof HTMLVideoElement) audio.createMediaElementSource(scene).connect(original);
  }
  const music = mix.music ? audio.createBufferSource() : undefined;
  if (music && mix.music) {
    music.buffer = mix.music;
    music.loop = true;
    const gain = audio.createGain();
    gain.gain.value = musicLevel;
    music.connect(gain).connect(destination);
  }

  let stream:MediaStream|undefined;
  let recorder:MediaRecorder|undefined;
  let musicStarted = false;
  let cancel: (()=>void)|undefined;
  const total = clips.reduce((seconds,clip)=>seconds+clip.seconds,0);
  try {
    compose(canvas,clips[0].scene,logo,frame);
    stream = canvas.captureStream(30);
    destination.stream.getAudioTracks().forEach(track => stream?.addTrack(track));
    const recording = new MediaRecorder(stream,{mimeType,videoBitsPerSecond:8_000_000});
    recorder = recording;
    const recordingError = new AbortController();
    const result = new Promise<Blob>((resolve,reject) => {
      const chunks:Blob[] = [];
      recording.ondataavailable = event => {if (event.data.size) chunks.push(event.data);};
      recording.onerror = () => {
        recordingError.abort();
        reject(new Error('Xuất video chưa hoàn tất.'));
      };
      recording.onstop = () => {
        const blob = new Blob(chunks,{type:recording.mimeType});
        if (blob.size) resolve(blob);
        else reject(new Error('Tệp xuất không có dữ liệu.'));
      };
    });
    void result.catch(()=>{});
    const stopSignal = AbortSignal.any([signal,recordingError.signal]);
    cancel = () => recordingError.abort();
    recording.start(1000);
    if (music) {music.start();musicStarted = true;}
    let elapsed = 0;
    for (const [index,clip] of clips.entries()) {
      stopSignal.throwIfAborted();
      const animate = index > 0 && clip.transition !== 'cut';
      const transitionLength = Math.min(.4,clip.seconds / 2);
      await playClip(clip, stopSignal, time => {
        const ratio = Math.min(1,time / transitionLength);
        const fraction = ratio * ratio * (3 - 2 * ratio);
        compose(canvas, clip.scene, logo, frame, animate && ratio < 1 ?
          {previous,type:clip.transition,fraction} : undefined);
        progress(Math.min(99,Math.floor((elapsed + time) / total * 100)));
      });
      elapsed += clip.seconds;
      if (clips[index + 1]?.transition && clips[index + 1].transition !== 'cut') {
        // Store the last scene without branding, then overlay the frame and logo once.
        const scene = clip.scene;
        const w = scene instanceof HTMLVideoElement ? scene.videoWidth : scene.naturalWidth;
        const h = scene instanceof HTMLVideoElement ? scene.videoHeight : scene.naturalHeight;
        const scale = Math.max(width/w,height/h);
        snapshot.fillStyle = '#000';
        snapshot.fillRect(0,0,width,height);
        snapshot.drawImage(scene,(width-w*scale)/2,(height-h*scale)/2,w*scale,h*scale);
      }
    }
    if (recording.state !== 'inactive') recording.stop();
    return await result;
  } finally {
    cancel?.();
    if (musicStarted) music?.stop();
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    stream?.getTracks().forEach(track=>track.stop());
    destination.stream.getTracks().forEach(track=>track.stop());
    previous.width = previous.height = 0;
  }
}

function playClip(clip:Clip, signal:AbortSignal, paint:(seconds:number)=>void) {
  const video = clip.scene instanceof HTMLVideoElement ? clip.scene : undefined;
  return new Promise<void>((resolve,reject) => {
    let animation = 0;
    const start = performance.now();
    const finish = (error?:unknown) => {
      cancelAnimationFrame(animation);
      signal.removeEventListener('abort',abort);
      if (video) {
        video.pause();
        video.onended = video.onerror = null;
      }
      if (error) reject(error);
      else resolve();
    };
    const abort = () => finish(signal.reason);
    const tick = () => {
      try {
        signal.throwIfAborted();
        const time = video?.currentTime ?? (performance.now() - start) / 1000;
        paint(Math.min(time,clip.seconds));
        if (video ? video.ended : time >= clip.seconds) finish();
        else animation = requestAnimationFrame(tick);
      } catch (error) {finish(error);}
    };
    signal.addEventListener('abort',abort,{once:true});
    if (signal.aborted) {abort();return;}
    if (video) {
      video.onerror = () => finish(new Error('Không phát được một clip trong danh sách.'));
      video.play().then(tick,finish);
    } else tick();
  });
}
