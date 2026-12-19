import {sounds,type Activity,type Sound} from '../systems/activity';

type FX=Exclude<Sound,'music'>;
const slot='tiandao.audio.v1';
// Pitch (zero = filtered noise), end pitch / filter cutoff, duration, delay and gain.
const voices:Record<Exclude<FX,'rain'|'wind'>,number[][]>={
 ui:[[880,660,.07,0,.06],[1320,990,.07,.03,.02]],
 walk:[[0,480,.1,0,.21],[108,56,.08,0,.03],[0,690,.1,.22,.14]],
 boat:[[0,1150,.49,0,.13],[290,110,.15,.15,.025]],
 clear:[[0,2700,.21,0,.1],[115,45,.14,.1,.16],[0,640,.24,.12,.23]],
 farm:[[0,880,.33,0,.23],[0,2600,.16,.12,.08],[240,100,.13,.17,.05]],
 build:[[180,75,.13,0,.19],[452,300,.07,0,.08],[0,1900,.08,0,.27],[164,66,.12,.25,.1]],
 forge:[[162,70,.14,0,.12],[900,895,.44,0,.077],[2175,2170,.53,0,.047],[3550,3550,.23,0,.021],[0,4500,.1,0,.13]],
 fish:[[0,2200,.25,0,.21],[400,870,.11,.08,.04],[620,1170,.09,.16,.036],[0,640,.52,.07,.22]],
 trade:[[1280,1280,.21,0,.062],[1926,1926,.17,0,.028],[1720,1720,.28,.12,.055],[2580,2580,.23,.12,.026]],
 drink:[[950,940,.38,0,.05],[2480,2470,.26,0,.034],[330,168,.15,.12,.079],[400,208,.16,.29,.066],[0,840,.43,.11,.13]],
 train:[[0,1850,.21,0,.16],[650,85,.16,0,.046],[1640,1640,.24,.11,.033]],
 hunt:[[392,83,.28,0,.095],[0,3700,.26,0,.07],[120,66,.12,.27,.09]],
 fight:[[0,2250,.21,0,.15],[133,49,.22,.11,.18],[0,430,.45,.18,.38],[166,90,.34,.19,.06]],
 write:[[0,4500,.12,0,.049],[0,3700,.2,.11,.06],[760,510,.08,.23,.026]]
};
export class Soundscape {
 private ctx?:AudioContext;
 private noise?:AudioBuffer;
 private muted=new Set<Sound>();
 private last=new Map<FX,number>();
 private channels=new Map<FX,GainNode>();
 private track?:HTMLAudioElement;
 private running=false;
 private sky='';
 private unlocked=false;
 constructor(){
  try{
   const list=JSON.parse(localStorage.getItem(slot)??'[]');
   if(Array.isArray(list))this.muted=new Set(list);
  }catch{/* Private browsing can disable storage. */}
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden){this.track?.pause();void this.ctx?.suspend();}
   else if(this.unlocked)this.unlock();
  });
 }
 enabled(key:Sound){return !this.muted.has(key);}
 toggle(key:Sound){
  if(this.enabled(key))this.muted.add(key);else this.muted.delete(key);
  try{localStorage.setItem(slot,JSON.stringify([...this.muted]));}catch{/* session only */}
  if(key==='music')this.music();
  else if(this.ctx){
   this.volume(key);
   if(this.enabled(key))this.preview(key);
  }
 }
 unlock(){
  this.unlocked=true;
  this.music();
  if(!window.AudioContext)return;
  if(!this.ctx){
   const c=this.ctx=new AudioContext();
   const buf=this.noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate);
   const data=buf.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
   const master=c.createDynamicsCompressor();master.connect(c.destination);
   for(const key of Object.keys(sounds) as Sound[]){
    if(key==='music')continue;
    const channel=c.createGain();channel.connect(master);
    this.channels.set(key,channel);this.volume(key);
   }
   this.ambience('wind');this.ambience('rain');
  }
  if(this.ctx.state!=='running')void this.ctx.resume().catch(()=>{});
 }
 private music(){
  if(!this.enabled('music')||document.hidden){this.track?.pause();return;}
  if(!this.track){
   this.track=new Audio(import.meta.env.BASE_URL+'audio/river.mp3');
   this.track.loop=true;this.track.volume=.34;
  }
  if(this.track.paused)void this.track.play().catch(()=>{});
 }
 private volume(key:FX){
  const c=this.ctx!,gain=this.channels.get(key)!.gain;
  const active=key==='ui'||this.running&&(key==='rain'?this.sky==='雨':key==='wind'?this.sky==='大風':true);
  gain.cancelScheduledValues(c.currentTime);
  gain.setTargetAtTime(this.enabled(key)&&active?1:0,c.currentTime,.022);
 }
 setScene(running:boolean,sky:string){
  if(this.running===running&&this.sky===sky)return;
  this.running=running;this.sky=sky;
  for(const key of this.channels.keys())this.volume(key);
 }
 private ambience(key:'rain'|'wind'){
  const c=this.ctx!,src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();
  src.buffer=this.noise!;src.loop=true;
  const wind=key==='wind';
  filter.type=wind?'bandpass':'highpass';filter.frequency.value=wind?370:1900;
  gain.gain.value=wind?.18:.042;
  if(wind){
   const lfo=c.createOscillator(),depth=c.createGain();
   lfo.frequency.value=.18;depth.gain.value=155;
   lfo.connect(depth).connect(filter.frequency);lfo.start();
  }
  src.connect(filter).connect(gain).connect(this.channels.get(key)!);src.start();
 }
 beat(job:Activity|'ui'){
  if(job!=='idle'&&(job==='ui'||this.running))this.preview(job,false);
 }
 preview(key:FX,manual=true){
  const c=this.ctx;
  if(!c||!this.enabled(key))return;
  const time=c.currentTime;
  if(!manual&&time-(this.last.get(key)??-1)<(key==='ui'?.05:.46))return;
  this.last.set(key,time);
  const channel=this.channels.get(key)!;
  if(manual){
   channel.gain.cancelScheduledValues(time);channel.gain.setValueAtTime(1,time);
   const weather=key==='wind'||key==='rain';
   if(weather?(!this.running||this.sky!==(key==='rain'?'雨':'大風')):!this.running)channel.gain.setTargetAtTime(0,time+1,.06);
  }
  if(key==='rain'||key==='wind')return;
  for(const [hz,end,d,delay,level] of voices[key]){
   const t=time+delay,gain=c.createGain();
   gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(level,t+.009);
   gain.gain.exponentialRampToValueAtTime(.0001,t+d);
   gain.connect(channel);
   if(hz){
    const src=c.createOscillator();
    src.frequency.setValueAtTime(hz,t);src.frequency.exponentialRampToValueAtTime(end,t+d);
    src.connect(gain);src.start(t);src.stop(t+d);
   }else{
    const src=c.createBufferSource(),filter=c.createBiquadFilter();
    filter.frequency.value=end;src.buffer=this.noise!;src.connect(filter).connect(gain);
    src.start(t,Math.random()*2,d);
   }
  }
 }
}
