'use client';

import { useEffect, useRef } from 'react';

export const soundtracks = [
  {id:'nang-luong', title:'Năng lượng', style:'Nhịp nhanh · video giới thiệu'},
  {id:'nhip-do-thi', title:'Nhịp đô thị', style:'Nhịp vừa · video thi công'},
  {id:'gon-gang', title:'Gọn gàng', style:'Sáng nhẹ · video sản phẩm'},
  {id:'dau-an', title:'Dấu ấn', style:'Chậm · video thương hiệu'},
];

export function SoundtrackPicker({selected, volume, keepOriginal, disabled, active, onTrack, onVolume, onOriginal}: {
  selected:string; volume:number; keepOriginal:boolean; disabled:boolean; active:boolean;
  onTrack:(value:string)=>void; onVolume:(value:number)=>void; onOriginal:(value:boolean)=>void;
}) {
  const preview = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    if (disabled || !active) preview.current?.pause();
  }, [disabled,active]);
  useEffect(() => {
    if (preview.current) preview.current.volume = volume / 100;
  }, [selected,volume]);
  return <fieldset className="soundtrack-picker" disabled={disabled}>
    <legend>Âm thanh video</legend>
    <label>Nhạc nền<select value={selected} onChange={event=>onTrack(event.target.value)}>
      <option value="">Không dùng nhạc nền</option>
      {soundtracks.map(track=><option value={track.id} key={track.id}>{track.title} — {track.style}</option>)}
    </select></label>
    {selected && <>
      <label>Âm lượng nhạc nền · {volume}%
        <input type="range" min="0" max="100" step="1" value={volume} onChange={event=>onVolume(event.target.valueAsNumber)}/>
      </label>
      <audio ref={preview} key={selected} controls preload="none" src={`/music/${selected}.mp3`} aria-label="Nghe thử nhạc nền"/>
      <p>Nhạc tự lặp nếu video dài hơn bản nhạc.</p>
    </>}
    <label className="soundtrack-original">
      <input type="checkbox" checked={keepOriginal} onChange={event=>onOriginal(event.target.checked)}/>
      Giữ âm thanh gốc
    </label>
  </fieldset>;
}

export async function loadSoundtrack(audio: AudioContext, id: string, signal: AbortSignal) {
  const track = soundtracks.find(item => item.id === id);
  if (!track) throw new Error('Không tìm thấy bản nhạc đã chọn.');
  try {
    const response = await fetch(`/music/${track.id}.mp3`, {signal});
    if (!response.ok) throw new Error();
    return await audio.decodeAudioData(await response.arrayBuffer());
  } catch {
    signal.throwIfAborted();
    throw new Error('Chưa tải được nhạc nền. Vui lòng thử lại hoặc chọn bản nhạc khác.');
  }
}
