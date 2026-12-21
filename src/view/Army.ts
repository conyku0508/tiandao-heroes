import {available,distribute,pool,maxParty,quote,kit,supplies,type Loadout,type Battle} from '../systems/units';
import {moves,order,overcast,canAct,costs,restGain} from '../systems/campaign';
import type {World} from '../systems/world';
import {clash} from './Showcase';

function button(root:HTMLElement,text:string,onClick:()=>void){
 const btn=document.createElement('button');btn.textContent=text;btn.onclick=onClick;root.append(btn);return btn;
}
function select(root:HTMLElement,label:string){
 const el=document.createElement('select');el.setAttribute('aria-label',label);root.append(el);return el;
}
export function estimate(team:Loadout[]){
 const {tier,soldiers,money,food}=quote(team);
 return team.length+'人（'+tier*5+'人內）'+soldiers+'兵 · 金 '+money+' 糧 '+food+'（暫定）';
}
export function prepare(w:World,root:HTMLElement,team:Loadout[],done:(result:Loadout[])=>void,home=false){
 const s=w.state;
 const ready=home?s.heroes:s.heroes.filter(h=>!h.busy&&!h.path.length&&!h.field&&!h.recovery&&h.target===null&&h.stamina>=10);
 const info=document.createElement('div'),bar=document.createElement('div');
 root.append(bar,info);bar.className='army-tools';
 const rows=document.createElement('div');root.append(rows);
 const report=()=>{
  const counts=supplies.map(k=>pool(s,k,home?undefined:team.map(t=>t.id))-team.reduce((n,u)=>n+u[k],0));
  const invalid=counts.some(n=>n<0)||team.some(u=>!home&&!u.soldiers||supplies.some(k=>!Number.isInteger(u[k])||u[k]<0||u[k]>1000));
  info.textContent=(start+1)+'–'+Math.min(team.length,start+size)+'/'+team.length+'　餘 '+counts.map((n,i)=>'兵武馬船符'[i]+(Number.isFinite(n)?n:'？')).join(' ');
  if(!team.length)info.textContent=home?'選好漢配發軍備。移除後套用可歸還庫存。':'請先選擇好漢，再分配士兵。';
  info.style.color=invalid?'#a12c1d':'';
  ok.disabled=invalid||(!home&&!team.length);
 };
 const size=innerHeight<350?1:innerHeight<420?2:3;
 let start=0;
 const add=select(bar,'加入部隊');
 const prev=button(bar,'‹',()=>{start-=size;draw()});
 const next=button(bar,'›',()=>{start+=size;draw()});
 prev.setAttribute('aria-label','前頁');next.setAttribute('aria-label','後頁');
 add.onchange=()=>{
  if(add.value==='')return;
  const id=Number(add.value),saved=s.campaign?.loadouts?.find(u=>u.id===id);
  team.push(saved?{...saved}:{id,soldiers:0,weapons:0,horses:0,ships:0,scrolls:0});
  start=Math.floor((team.length-1)/size)*size;draw();
 };
 button(bar,'均分',()=>{team=distribute(s,team.map(t=>t.id),home);draw()});
 const ok=button(bar,home?'套用':'完成',()=>done(team));ok.className='primary';
 function draw(){
  rows.replaceChildren();add.replaceChildren(new Option('＋ 選好漢',''));
  for(const h of ready)if(!team.some(u=>u.id===h.id)){
   const p=w.people[h.id];add.add(new Option(p.name+' · '+p.profession+' · 體 '+Math.floor(h.stamina),String(h.id)));
  }
  add.disabled=add.options.length===1||(!home&&team.length>=maxParty);
  start=Math.max(0,Math.min(start,Math.floor((team.length-1)/size)*size));
  prev.disabled=start===0;next.disabled=start+size>=team.length;
  for(const u of team.slice(start,start+size)){
   const row=document.createElement('div');row.className='unit-kit';rows.append(row);
   const name=w.people[u.id].name;
   button(row,name+' ×',()=>{team=team.filter(t=>t!==u);draw()}).setAttribute('aria-label','移除'+name);
   for(const k of supplies){
    const label=document.createElement('label'),input=document.createElement('input');
    label.append(kit[k],input);row.append(label);
    input.type='number';input.inputMode='numeric';input.min=!home&&k==='soldiers'?'1':'0';input.max='1000';
    input.setAttribute('aria-label',name+kit[k]);input.value=String(u[k]);
    input.onfocus=()=>input.select();
    input.oninput=()=>{u[k]=input.valueAsNumber;report()};
   }
  }
  report();
 }
 draw();
}

export function field(w:World,scene:Phaser.Scene,root:HTMLElement,b:Battle,redraw:(msg:string)=>void){
 const status=document.createElement('div');root.append(status);
 status.textContent=b.target+'　'+b.round+'/30　'+(overcast(b)?'陰':'晴')+'　敵兵 '+b.enemy+
  (b.confused?' 混亂':b.enemyEnergy<10?' 重傷':'')+'　未動 '+b.units.filter(available).length+'/'+b.units.length;
 const pick=select(root,'選擇部隊');
 for(const u of b.units){
  const opt=new Option(w.people[u.id].name+' · '+(!u.soldiers?'潰敗':u.acted?'已行動':u.moved?'已移動':u.boosted?'再行動':'可行動')+' · 兵 '+u.soldiers+' · 距 '+u.range,String(u.id));
  opt.disabled=!available(u);pick.add(opt);
 }
 pick.value=String((b.units.find(t=>available(t)&&(t.moved||t.boosted))??b.units.find(available)!).id);
 const card=document.createElement('div');root.append(card);card.className='unit-card';
 function show(){
  const u=b.units.find(t=>t.id===Number(pick.value))!;
  card.replaceChildren();
  const detail=document.createElement('div');card.append(detail);
  detail.textContent='體 '+Math.floor(w.state.heroes[u.id].stamina)+'　武 '+u.weapons+'　馬 '+u.horses+'　船 '+u.ships+'　符 '+u.scrolls+'　散 '+u.reserve+'　士氣 '+(w.state.heroes[u.id].corps?.morale??w.state.campaign!.morale);
  const commands=document.createElement('div');card.append(commands);commands.className='army-tools';
  const tactic=select(commands,'戰術');
  for(const m of moves){
   const why=canAct(w,b,u,m);
   const opt=new Option(m+(why?' · '+why:m==='休息'?' · 體 +'+restGain(w.state.heroes[u.id].stamina,u)+(u.moved?' 暫定':''):' · 體 '+costs[m]),m);
   opt.disabled=!!why;tactic.add(opt);
  }
  tactic.selectedIndex=moves.findIndex(m=>!canAct(w,b,u,m));
  const move=()=>moves[tactic.selectedIndex];
  clash(scene,card,w.people[u.id].name,b.target,move);
  button(commands,'執行戰術',()=>redraw(order(w,{type:'fight',id:u.id,move:move()}))).className='primary';
 }
 pick.onchange=show;show();
}
