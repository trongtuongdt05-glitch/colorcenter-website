import { ALL_FORMATS, BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output, canEncodeAudio } from 'mediabunny';

export async function toSocialMp4(recording:Blob, signal:AbortSignal, progress:(fraction:number)=>void) {
  signal.throwIfAborted();
  const input = new Input({source:new BlobSource(recording),formats:ALL_FORMATS});
  try {
    const [video,audio] = await Promise.all([input.getPrimaryVideoTrack(),input.getPrimaryAudioTrack()]);
    if (!video) throw new Error('Tệp ghi chưa có hình. Vui lòng xuất lại video.');
    if (audio && await audio.getCodec() !== 'aac' && !await canEncodeAudio('aac')) {
      const { registerAacEncoder } = await import('@mediabunny/aac-encoder');
      registerAacEncoder();
    }
    const target = new BufferTarget();
    const output = new Output({format:new Mp4OutputFormat({fastStart:'in-memory'}),target});
    const conversion = await Conversion.init({
      input, output, tracks:'primary', showWarnings:false,
      video:{codec:'avc'},
      audio:{codec:'aac'},
    });
    if (!conversion.isValid || !conversion.utilizedTracks.includes(video) ||
      (audio && !conversion.utilizedTracks.includes(audio))) {
      throw new Error('Trình duyệt này chưa mã hóa được MP4 H.264 + AAC. Hãy thử Chrome hoặc Edge bản mới trên máy tính.');
    }
    conversion.onProgress = progress;
    const cancel = () => {void conversion.cancel().catch(()=>{});};
    signal.throwIfAborted();
    signal.addEventListener('abort',cancel,{once:true});
    try {await conversion.execute();}
    finally {signal.removeEventListener('abort',cancel);}
    signal.throwIfAborted();
    if (!target.buffer?.byteLength) throw new Error('Chưa tạo được video MP4.');
    return new Blob([target.buffer],{type:'video/mp4'});
  } finally {
    input.dispose();
  }
}
