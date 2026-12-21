import {catalogue} from '../data/chapters';
import {names,identity,attributes,labels as titles,assessment} from '../data/people';
import {sounds} from '../systems/activity';
import {type Move} from '../systems/campaign';
import {perform,type Pose} from './Performance';
import {loadFigures,ready} from './FullFigure';

const labels:Record<Pose,string>={...sounds,clinic:'搗藥',idle:'待命',duel:'近戰',shoot:'射擊',magic:'妖術',fire:'放火',rock:'落石',heal:'療傷'};
const tactics:Record<Move,Pose>={
 進軍:'walk',圍攻:'duel',單挑:'duel',使敵混亂:'magic',試探攻擊:'duel',頑強攻擊:'duel',果斷突擊:'duel',普通射擊:'shoot',連續射擊:'shoot',狙擊:'shoot',
 落石:'rock',放火:'fire',妖術:'magic',道符療傷:'heal',召集士兵:'idle',休息:'idle',撤退:'walk'
};
function stage(scene:Phaser.Scene,parent:Element,actor:()=>string,pose:()=>Pose,enemy?:string){
 const canvas=document.createElement('canvas');
 parent.append(canvas);canvas.width=480;canvas.height=252;
 const c=canvas.getContext('2d')!;
 let f=0;
 function paint(){
  if(!canvas.isConnected)return;
  if(canvas.parentElement?.hidden){window.setTimeout(paint,160);return}
  c.setTransform(4,0,0,4,0,0);c.clearRect(0,0,120,63);
  const name=actor(),action=pose();
  const missing=(enemy?[name,enemy]:[name]).filter(n=>!ready(scene,n));
  if(missing.length){
   void loadFigures(scene,missing);
   c.fillStyle='#233848';c.fillText('載入圖稿中…',30,34);
  }else{
   c.save();c.translate(enemy?26:action==='idle'||action==='walk'?60:40,55);
   perform(scene,c,name,action,f);
   c.restore();
   if(enemy){
    c.save();c.translate(95,55);c.scale(-1,1);
    perform(scene,c,enemy,'duel',(f+6)%12);c.restore();
   }
   canvas.dataset.actor=name;
  }
  f=(f+1)%12;
  window.setTimeout(paint,90);
 }
 paint();
}

export function clash(scene:Phaser.Scene,pane:Element,name:string,target:string,move:()=>Move){
 const stageBox=document.createElement('div');
 stageBox.className='clash';pane.prepend(stageBox);
 stageBox.title='對手為守軍示意';
 stage(scene,stageBox,()=>name,()=>tactics[move()],target==='東京'?'高俅':name==='史文恭'?'索超':'史文恭');
}
export function gallery(scene:Phaser.Scene,pane:Element,initial:string){
 const root=document.createElement('div');
 root.className='gallery';
 root.innerHTML='<div></div><section><select aria-label="圖鑑人物"></select><select aria-label="試看動作"></select><button aria-label="上一位">◀</button><button aria-label="下一位">▶</button></section>';
 pane.append(root);
 const stats=document.createElement('div'),preview=root.firstElementChild!;
 stats.className='assessment';stats.hidden=true;
 root.insertBefore(stats,preview);
 const roster=catalogue();
 const [people,poses]=Array.from(root.querySelectorAll('select'));
 names.forEach((name,i)=>people.add(new Option((i+1)+' · '+name+' '+identity(name).alias,name)));
 people.value=initial;
 if(people.selectedIndex<0)people.selectedIndex=0;
 poses.add(new Option('能力與依據','stats'));
 poses.add(new Option('列傳','story'));
 for(const key of ['idle','walk','boat','clear','farm','build','forge','fish','trade','drink','write','clinic','train','hunt','fight','duel','shoot','magic','fire','rock','heal'] as Pose[])
  poses.add(new Option(labels[key],key));
 poses.value='idle';
 function refresh(){
  const p=roster[people.selectedIndex];
  const {reason,estimated,reading,basis}=assessment(p.name);
  const story=poses.value==='story';
  stats.hidden=!story&&poses.value!=='stats';
  preview.toggleAttribute('hidden',!stats.hidden);
  if(stats.hidden)return;
  const line=(value:string)=>{
   const el=document.createElement('div');el.textContent=value;stats.append(el);
  };
  stats.replaceChildren();
  if(story){
   line(identity(p.name).bio);
   if(reading)line('延伸閱讀 · '+reading);
   return;
  }
  for(let i=0;i<7;i+=2){
   line(attributes.slice(i,i+2).map((k,j)=>titles[i+j]+' '+p[k]+(estimated[i+j]?'＊':'')).join('　'));
  }
  line((estimated.some(Boolean)?'＊暫定 · '+basis+'　':'')+(p.reference??(p.provisional?'':'青衫攻略')));
  line(reason);
 }
 people.onchange=poses.onchange=refresh;
 root.querySelectorAll('button').forEach((button,i)=>button.onclick=()=>{
  people.selectedIndex=(people.selectedIndex+names.length+(i?1:-1))%names.length;refresh();
 });
 stage(scene,preview,()=>people.value,()=>poses.value as Pose);
}
