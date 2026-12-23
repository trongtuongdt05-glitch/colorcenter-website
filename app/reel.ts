export function mountReel(root:HTMLElement){
 const strip=root.querySelector<HTMLElement>('.cc-film')!;
 const frame=root.querySelector<HTMLElement>('.cc-window')!;
 const count=Number(root.dataset.count);
 const mq=matchMedia('(prefers-reduced-motion: reduce)');
 let paused=mq.matches,shown=false,pos=0,length=0,step=0,last=0,raf=0,goal:number|null=null;
 let keyboardFocus=false;
 let start=0,origin=0,held=-1,drag=false,block=false;
 const paint=()=>{
  if(!length)return;
  pos=(pos%length+length)%length;
  strip.style.transform='translate3d('+(-pos)+'px,0,0)';
 };
 const frameStep=(t:number)=>{
  raf=0;
  const elapsed=last?Math.min(t-last,50):0;last=t;
  if(goal!==null){
   const dx=goal-pos;
   pos+=dx*(1-Math.exp(-elapsed/95));
   if(Math.abs(dx)<.3||mq.matches){pos=goal;goal=null}
   else if(pos<0){pos+=length;goal+=length}
   else if(pos>=length){pos-=length;goal-=length}
  }else if(!paused&&!keyboardFocus&&held===-1)pos+=elapsed*(frame.clientWidth<650?.032:.043);
  paint();schedule()
 };
 function schedule(){
  if(raf)return;
  if(shown&&!document.hidden&&length&&((!paused&&!keyboardFocus&&held===-1)||goal!==null))raf=requestAnimationFrame(frameStep);
  else last=0;
 }
 function set(stop:boolean){
  paused=stop;goal=null;last=0;
  schedule()
 }
 function size(){
  const first=strip.children[0] as HTMLElement;
  const copy=strip.children[count] as HTMLElement;
  if(!first||!copy)return;
  const before=length;
  length=copy.getBoundingClientRect().left-first.getBoundingClientRect().left;
  step=length/count;
  pos=before?pos*length/before:0;goal=null;paint();schedule()
 }
 const observe=new ResizeObserver(size);observe.observe(frame);
 const visible=new IntersectionObserver(([e])=>{shown=e.isIntersecting;last=0;schedule()});visible.observe(frame);
 const abort=new AbortController(),opt={signal:abort.signal};
 function move(d:number){goal=(Math.round(pos/step)+d)*step;schedule()}
 document.addEventListener('visibilitychange',()=>{last=0;schedule()},opt);
 mq.addEventListener('change',()=>set(mq.matches),opt);
 frame.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  held=e.pointerId;start=e.clientX;origin=pos;drag=block=false;
 },opt);
 frame.addEventListener('pointermove',e=>{
  if(e.pointerId!==held)return;
  const dx=e.clientX-start;
  if(!drag&&Math.abs(dx)<8)return;
  if(!drag){drag=true;goal=null;frame.setPointerCapture(held)}
  pos=origin-dx;paint()
 },opt);
 const up=(e:PointerEvent)=>{if(e.pointerId!==held)return;held=-1;block=drag;drag=false;schedule()};
 window.addEventListener('pointerup',up,opt);window.addEventListener('pointercancel',up,opt);
 frame.addEventListener('click',e=>{
  if(block&&e.detail){e.preventDefault();block=false}
 },opt);
 frame.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}
  if(e.key===' '){e.preventDefault();set(!paused)}
 },opt);
 frame.addEventListener('focusin',e=>{
  const target=e.target as HTMLElement;
  if(!target.matches(':focus-visible'))return;
  keyboardFocus=true;
  const card=target.closest<HTMLElement>('.cc-shot');
  if(card){frame.scrollLeft=0;pos=Number(card.dataset.index)*step;paint()}
 },opt);
 frame.addEventListener('focusout',e=>{if(!frame.contains(e.relatedTarget as Node|null)){keyboardFocus=false;schedule()}},opt);
 size();set(paused);
 return ()=>{abort.abort();observe.disconnect();visible.disconnect();cancelAnimationFrame(raf)}
}
