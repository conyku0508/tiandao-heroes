import {arms,baseline,type Arm} from '../systems/drills';
import {missions,loot,trade,level,odds,fort,type Task,type Item} from '../systems/envoys';
import {sites} from '../data/maps/basins';
import {roads,appeal,idle} from '../systems/roads';
import {field,prepare,estimate} from './Army';
import {distribute,maxParty,type Loadout} from '../systems/units';
import {gallery} from './Showcase';
import {goods,order,stock,day,targets,fresh,expired,type Good,type Order} from '../systems/campaign';
import type {World} from '../systems/world';
import {definitions} from '../data/rules';

export function council(w:World,scene:Phaser.Scene,guide:()=>void,save:()=>Promise<void>){
 const dialog=document.createElement('dialog');
 dialog.id='council';
 const s=w.state;s.campaign??=fresh();
 let page=s.campaign?.battle?'交鋒':'人事',person=0,place=targets.find(t=>t!==w.title)!;
 let task:Task='親善',item:Item='money',town=place;
 let team:Loadout[]=[];
 let arm:Arm="步兵";
 let good:Good='food',plot=-1;
 dialog.onclose=()=>dialog.remove();
 document.body.append(dialog);
 function draw(message=''){
  const c=s.campaign??fresh(),battle=c.battle;
  const tabs=battle?['交鋒','軍備']:['人事','賞賜','內政','交易','軍備','外交','遠征'];
  dialog.innerHTML='<div class="c-title">聚義堂 · '+w.title+'<button aria-label="關閉指令">×</button></div><div class="c-body"><aside></aside><section></section></div><div class="c-log" role="status"></div>';
  const pane=dialog.querySelector('section')!,side=dialog.querySelector('aside')!;
  dialog.querySelector('button')!.onclick=()=>dialog.close();
  dialog.querySelector('.c-log')!.textContent=message||'金 '+s.money+'　糧 '+s.food+'　民望 '+(s.fame??0)+'　未配兵 '+c.soldiers;
  function button(text:string,click:()=>void,parent:Element=pane){
   const b=document.createElement('button');b.textContent=text;b.onclick=click;parent.append(b);return b;
  }
  function run(text:string,cmd:Order){
   return button(text,()=>{
    const result=order(w,cmd);
    if(c.battle)page='交鋒';else if(page==='交鋒')page='遠征';
    draw(result);
   });
  }
  function line(text:string){
   const p=document.createElement('p');p.textContent=text;pane.append(p);
  }
  function select(label:string,items:string[],i:number,change:(i:number)=>void){
   const el=document.createElement('select');el.setAttribute('aria-label',label);
   items.forEach(t=>el.add(new Option(t,t)));el.selectedIndex=i;
   el.onchange=()=>{change(el.selectedIndex);draw()};pane.append(el);
  }
  for(const name of tabs)button(name,()=>{page=name;draw()},side).classList.toggle('primary',name===page);
  if(!battle)button('圖鑑',()=>{page='圖鑑';draw()},side).classList.toggle('primary',page==='圖鑑');
  button('說明',()=>{dialog.close();guide()},side);
  button('手冊',()=>window.open(import.meta.env.BASE_URL+'manual.html','_blank','noopener'),side);
  button('存檔',async()=>{try{await save();draw('已存檔')}catch{draw('存檔失敗')}},side);
  const d=w.people[person];
  const choose=()=>select('選擇好漢',w.people.map((p,i)=>p.name+' · '+p.profession+' · '+s.heroes[i].status),person,i=>person=i);
  if(page==='圖鑑'){gallery(scene,pane,d.name)}else if(page==='人事'){
   const r=roads(w);
   if(!r.visitors.length)line('暫無訪客。建好市場或酒館，開啟時間等待旅人抵達。民望越高越容易吸引來客。');
   else {
    line('選派說客，會面後才判定。進言為暫估。');
    choose();
    for(const v of r.visitors){
     const place=s.buildings.find(b=>b.id===v.building);
     const title=v.name+' · '+(place?.kind==='market'?'市場':'酒館')+' ('+v.x+','+v.y+')';
     if(v.path.length)line(title+' 途中');
     else if(v.agent!==undefined)line(title+' · '+w.people[v.agent].name+' '+s.heroes[v.agent].status);
     else run('邀請 '+title+' · '+appeal(w,person,v.name)+'%',{type:'hire',name:v.name,id:person});
    }
   }
   const counts=new Map<string,number>();
   for(const place of Object.values(r.locations))counts.set(place,(counts.get(place)??0)+1);
   const detail=document.createElement('details'),title=document.createElement('summary');
   title.textContent='各地動向 · '+Object.keys(r.locations).length+' 人在外';
   detail.append(title,[...counts].map(([k,n])=>k+' '+n).join('　'));pane.append(detail);
  }else if(page==='賞賜'){
   choose();line('忠義 '+(d.honour??'—')+'　仁愛 '+(d.kindness??'—')+'　勇氣 '+(d.bravery??'—'));
   line('與首領最高德性相同可結義。受賞增加攻勢，結義減輕反擊。');
   run(c.oaths.includes(person)?'已結義':'義結金蘭 '+c.oaths.length+'/10',{type:'oath',id:person});
   run(c.gifts.includes(person)?'已受賞':(c.treasures?'賞賜寶物 ×1':'賞賜兵器 ×1'),{type:'gift',id:person});
  }else if(page==='內政'){
   const plots=s.buildings.filter(b=>['farmland','fishery','market','tavern'].includes(b.kind)&&b.progress===1);
   const b=plots.find(b=>b.id===plot)??plots[0];
   if(b){
    select('擴建設施',plots.map(t=>definitions[t.kind].name+' ('+t.x+','+t.y+') '+t.level+' 級'),plots.indexOf(b),i=>plot=plots[i].id);
    run(b.level===3?'已達三級':'擴建 · 金 '+b.level*200,{type:'upgrade',id:b.id});
   }
   run('施糧 · 糧 100',{type:'alms'});
   line('民心 '+Math.floor(s.satisfaction)+'　擴建增加規模與產量。稅率可在寨務調整。');
  }else if(page==='交易'){
   const keys=Object.keys(goods) as Good[];
   select('商品',keys.map(k=>goods[k][0]+' · 庫存 '+stock(w,k)),keys.indexOf(good),i=>good=keys[i]);
   const [,amount,price]=goods[good];
   line('每批 '+amount+'　暫定固定市價');
   run('買入 · 金 '+price,{type:'buy',item:good});run('賣出 · 得金 '+Math.floor(price*.7),{type:'sell',item:good});
  }else if(page==='軍備'){
   line('庫存 · 兵 '+c.soldiers+'　兵器 '+stock(w,'weapons')+'　軍馬 '+c.horses+'　軍船 '+c.ships+'　道符 '+c.scrolls);
   if(battle){
    for(const u of battle.units)line(w.people[u.id].name+'　兵 '+u.soldiers+'　武 '+u.weapons+'　馬 '+u.horses+'　船 '+u.ships+'　符 '+u.scrolls);
   }else{
    run('徵兵 · 金糧各 60',{type:'draft'});button('兵額與操練',()=>{page='操練';draw()});
    button('整頓軍備 · '+(c.loadouts?.length??0)+' 隊',()=>{page='整備';draw()});
    line('徵兵補本營庫存。整頓軍備直接配發，兵額與操練設定工作補兵。');
   }
   line('已佔領　'+(c.occupied.join('、')||'尚無'));
  }else if(page==='操練'){
   pane.classList.add('drills');
   const h=s.heroes[person],a=h.corps??baseline(c.morale);
   const roster=w.people.map((p,i)=>{
    const soldiers=c.loadouts?.find(u=>u.id===i)?.soldiers??0;
    return p.name+' · 兵 '+soldiers+' / 目標 '+(s.heroes[i].corps?.ideal??0)+' · '+s.heroes[i].status;
   });
   select('整軍好漢',roster,person,i=>person=i);
   line('士氣 '+a.morale+'　'+arms.map(k=>k+' '+a[k]).join('　'));
   const input=document.createElement('input');
   input.type='number';input.min='0';input.max='1000';input.value=String(a.ideal);input.inputMode='numeric';
   input.setAttribute('aria-label','理想兵數');input.style.cssText='height:44px;width:76px;font:inherit;text-align:center';
   pane.append(input);
   button('設定理想兵數',()=>draw(order(w,{type:'ideal',id:person,n:input.valueAsNumber})));
   button('千人',()=>draw(order(w,{type:'ideal',id:person,n:1000})));
   select('訓練兵種',[...arms],arms.indexOf(arm),i=>arm=arms[i]);
   run('操練 · 糧 30',{type:'train',id:person,arm});
   line('工作滿一日補兵，0 停募。每場同時訓一隊，滿一日士氣 +15、熟練 +10（暫定）。');
   for(const t of c.drills??[])line(w.people[t.id].name+' · '+t.arm+' · '+s.heroes[t.id].status);
  }else if(page==='外交'){
   const towns=sites.filter(t=>t.title!==w.title&&!c.occupied.includes(t.title));
   if(!towns.length){line('各地皆已歸附');return}
   if(!towns.some(t=>t.title===town))town=towns[0].title;
   const f=fort(w,town),tasks=Object.keys(missions) as Task[],items=Object.keys(loot) as Item[];
   pane.classList.add('envoys');
   select('對方城寨',towns.map(t=>t.region+' · '+t.title+(s.heroes.some(h=>h.prison===t.title)?' 有俘虜':'')),towns.findIndex(t=>t.title===town),i=>town=towns[i].title);
   line('友好 '+f.friends+' · 盟期 '+Math.max(0,f.treaty-day(w))+' 日 · '+(f.sleep?'昏睡 '+f.sleep+' 日':'金 '+f.stock.money+' 糧 '+f.stock.food));
   if(f.mission)line(w.people[f.mission.id].name+' 執行'+f.mission.task+'中');
   else{
    select('外交指令',tasks,tasks.indexOf(task),i=>task=tasks[i]);
    if(task==='索討'||task==='竊盜')select('索取物資',items.map(k=>loot[k]+' × '+f.stock[k]),items.indexOf(item),i=>item=items[i]);
    const priority=(i:number)=>level(w,i,task)+(idle(s.heroes[i])?10:0);
    const ids=w.people.map((_,i)=>i).sort((a,b)=>priority(b)-priority(a));
    if(level(w,person,task)<missions[task]||!idle(s.heroes[person]))person=ids.find(i=>idle(s.heroes[i])&&level(w,i,task)>=missions[task])??person;
    select('使者',ids.map(i=>w.people[i].name+' · '+trade(task)+' '+level(w,i,task)+' · '+s.heroes[i].status),ids.indexOf(person),i=>person=ids[i]);
    const cmd={type:'send',task,town,item,id:person} as const;
    const reason=!idle(s.heroes[person])?'須待命':level(w,person,task)<missions[task]?'需 '+trade(task)+' '+missions[task]+' 級':'';
    run(reason||'派遣 · 金 80 · 暫估 '+odds(w,cmd)+'%',cmd).disabled=!!reason;
    line('需 '+trade(task)+' '+missions[task]+' 級 · 一日回報 · 每兩次出使提升一級（暫定）');
   }
   line('駐守　'+(f.staff.join('、')||'無')+' · 我方寶物 '+(c.treasures??0));
  }else if(page==='整備'){
   prepare(w,pane,structuredClone(c.loadouts??[]),result=>{
    const msg=order(w,{type:'equip',team:result});
    team=[];page='軍備';draw(msg);
   },true);
  }else if(page==='編制'){
   prepare(w,pane,structuredClone(team),result=>{team=result;person=team[0].id;page='遠征';draw()});
  }else if(page==='遠征'){
   const armed=(c.loadouts??[]).filter(u=>{
    const h=s.heroes[u.id];
    return u.soldiers&&!h.busy&&h.target===null&&!h.path.length&&!h.field&&!h.recovery&&h.stamina>=10;
   }).slice(0,maxParty);
   const saved=c.loadouts?.find(u=>u.id===person);
   const party=team.length?team:saved?[saved]:distribute(s,[person]);
   if(team.length)line(team.slice(0,4).map(u=>w.people[u.id].name).join('、')+(team.length>4?'…':''));
   else choose();
   line(estimate(party));
   select('進軍要塞',targets.map(t=>t+(t===w.title?' · 本寨':c.occupied.includes(t)?' · 已佔':'')),targets.indexOf(place),i=>place=targets[i]);
   button('編制',()=>{
    if(!team.length){
     const h=s.heroes[person];
     team=h.target===null&&!h.path.length&&!h.field&&!h.recovery&&h.stamina>=10?structuredClone(party):[];
    }
    page='編制';draw();
   });
   if(armed.length)button('調集 '+armed.length+' 隊',()=>{team=structuredClone(armed);page='編制';draw()});
   if(team.length)button('重選',()=>{team=[];draw()});
   for(const raid of [false,true])button(raid?'掠奪':'佔領',()=>{
    const result=order(w,{type:'march',target:place,id:person,team:party,raid});
    if(c.battle||s.campaign?.battle){team=[];page='交鋒'}
    draw(result);
   });
   line(c.won?'已擒高俅，奉詔功成':expired(w)?'已過期限，可繼續經營':(s.fame??0)>=1000?'聖旨已至，可攻東京':'最多 20 人，至少 20 兵。民望達千，1128 年前佔領東京。');
  }else if(battle){
   field(w,scene,pane,battle,msg=>{if(!c.battle)page='遠征';draw(msg)});
  }
 }
 draw();dialog.showModal();
}
