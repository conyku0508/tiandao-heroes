import {available,checkTeam,distribute,quote,issue,personal,validHome,shortage,validUnits,type Battle,type Unit,type Loadout} from './units';
import type {World,State} from './world';
import {RULES,type BuildingKind} from '../data/rules';
import {catalogue,roster,calendar,type Person} from '../data/chapters';
import {sites} from '../data/maps/basins';

// Simplified single-fort campaign. Prices, costs, AI and outcomes are balance drafts.
export const goods={food:['糧食',100,40],weapons:['武器',10,80],horses:['軍馬',10,120],ships:['軍船',10,90],scrolls:['道符',20,50]} as const;
export type Good=keyof typeof goods;
export const regions=[...new Set(sites.map(t=>t.region))];
export const targets=[...sites.map(t=>t.title),'東京'];
export const moves=['進軍','試探攻擊','頑強攻擊','果斷突擊','圍攻','單挑','普通射擊','連續射擊','狙擊','落石','放火','妖術','道符療傷','召集士兵','使敵混亂','休息','撤退'] as const;
export type Move=typeof moves[number];
export type Campaign={
 loadouts?:Loadout[];recruits:string[];oaths:number[];gifts:number[];soldiers:number;morale:number;horses:number;ships:number;scrolls:number;
 friends:number[];treaties:number[];occupied:string[];battle?:Battle;won:boolean;lastCall:number;
};
export function fresh():Campaign{
 return {recruits:[],oaths:[],gifts:[],soldiers:0,morale:40,horses:0,ships:0,scrolls:0,
  friends:regions.map(()=>0),treaties:regions.map(()=>0),occupied:[],won:false,lastCall:-1};
}
const candidates=catalogue().slice(0,108);
export function company(s:State){
 const team=roster(s.choice);
 for(const name of s.campaign?.recruits??[]){
  const d=candidates.find(d=>d.name===name);
  if(!d||team.some(p=>p.name===name))throw Error('錄用名冊損毀');
  team.push(d);
 }
 return team;
}
export function validateCampaign(s:State){
 const c=s.campaign;if(!c)return;
 const num=(n:number,max=1e7)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
 const list=(a:unknown[])=>Array.isArray(a)&&new Set(a).size===a.length;
 const id=(n:number)=>num(n,s.heroes.length-1);
 const b=c.battle;
 if(!s.choice||!list(c.recruits)||!list(c.occupied)||!c.occupied.every(t=>targets.includes(t))||
 !list(c.oaths)||c.oaths.length>10||!c.oaths.every(n=>id(n)&&n>0)||!list(c.gifts)||!c.gifts.every(id)||
 !num(c.morale,100)||![c.soldiers,c.horses,c.ships,c.scrolls,c.lastCall+1].every(n=>num(n))||
 typeof c.won!=='boolean'||![c.friends,c.treaties].every(a=>Array.isArray(a)&&a.length===regions.length&&a.every(n=>num(n)))||
 b&&(!targets.includes(b.target)||!validUnits(s,b)||typeof b.raid!=='boolean'||!num(b.round,30)||!b.round||
 !num(b.enemy)||!b.enemy)||c.loadouts!==undefined&&!validHome(s,c.loadouts))throw Error('軍務存檔損毀');
}
export const day=(w:World)=>Math.floor(w.state.tick/RULES.dayTicks);
export const expired=(w:World)=>!!w.state.choice&&calendar(w.state.choice,w.state.tick).year>=1128;
const regionOf=(title:string)=>regions.indexOf(sites.find(t=>t.title===title)?.region??'京畿');
export const stock=(w:World,k:Good)=>k==='food'||k==='weapons'?w.state[k]??0:w.state.campaign?.[k]??0;
export function guests(w:World){
 const pool=candidates.filter(d=>!w.people.some(p=>p.name===d.name));
 const start=pool.length?(day(w)*3)%pool.length:0;
 return [...pool.slice(start),...pool.slice(0,start)].slice(0,3);
}
function trait(p:Person){
 const a=[p.honour,p.kindness,p.bravery];
 if(a.includes(undefined))return -1;
 return a.indexOf(Math.max(...a as number[]));
}
export function fee(w:World,d:Person){
 const tavern=w.state.buildings.some(b=>b.kind==='tavern'&&b.progress===1);
 return Math.max(50,Math.round((d.strength+d.intelligence+d.skill)*2-(w.people[0].kindness??50)-(w.state.fame??0)/3-(tavern?100:0)));
}
export type Order=
 |{type:'buy'|'sell';item:Good}|{type:'hire';name:string}|{type:'gift'|'oath'|'upgrade';id:number}
 |{type:'train'|'draft'|'alms'}|{type:'visit'|'ally'|'cancel';region:number}
 |{type:'equip';team:Loadout[]}|{type:'march';team?:Loadout[];target:string;id:number;raid:boolean}|{type:'fight';id?:number;move:Move};

export function order(w:World,o:Order):string{
 const s=w.state;if(!s.choice)return '請先建立劇本新局';
 const c=s.campaign??=fresh();
 const has=(kind:BuildingKind)=>s.buildings.some(b=>b.kind===kind&&b.progress===1);
 const done=(text:string)=>{w.note(text);return text};
 if(c.battle&&o.type!=='fight')return '請先結束遠征';
 switch(o.type){
 case 'equip':{
  if(!validHome(s,o.team))return '請選不同好漢，軍備各項 0 至 1000';
  const error=shortage(s,o.team,true);
  if(error)return error;
  issue(s,o.team,true);
  return done('整頓軍備完成，共 '+o.team.length+' 隊');
 }
 case 'buy':case 'sell':{
  const [name,count,price]=goods[o.item],buy=o.type==='buy',cost=buy?price:-Math.floor(price*.7);
  if(buy&&s.money<cost)return '金錢不足';
  if(!buy&&stock(w,o.item)<count)return '庫存不足';
  const n=stock(w,o.item)+(buy?count:-count);
  if(o.item==='food'||o.item==='weapons')s[o.item]=n;else c[o.item]=n;
  s.money-=cost;return done((buy?'買入':'售出')+name+' '+count);
 }
 case 'hire':{
  const d=guests(w).find(p=>p.name===o.name);if(!d)return '此人已離開';
  const cost=fee(w,d);if(s.money<cost)return '金錢不足';
  const tile=w.tiles.filter(t=>t.kind==='plain'&&w.walkable(t.x,t.y)&&!s.heroes.some(h=>h.x===t.x&&h.y===t.y))
   .sort((a,b)=>Math.hypot(a.x-30,a.y-28)-Math.hypot(b.x-30,b.y-28))[0];
  if(!tile)return '寨內無空地';
  s.money-=cost;c.recruits.push(d.name);w.people.push({...d});
  s.heroes.push({id:s.heroes.length,x:tile.x,y:tile.y,stamina:d.health,path:[],status:'待命',target:null});
  return done(d.name+' 入寨，可派工');
 }
 case 'alms':
  if(s.food<100||s.satisfaction>=100)return '需糧 100 且民心未滿';
  s.food-=100;s.satisfaction=Math.min(100,s.satisfaction+8);return done('開倉施糧，民心上升');
 case 'gift':case 'oath':{
  const p=w.people[o.id];if(!p||!o.id)return '請選部屬';
  if(o.type==='gift'){
   if(c.gifts.includes(o.id))return '此人已受賞';
   if((s.weapons??0)<1)return '請先取得武器';
   s.weapons!--;c.gifts.push(o.id);return done(p.name+' 獲賜武器，出征攻勢增強');
  }
  if(c.oaths.includes(o.id)||c.oaths.length>=10)return '已結義或已達十人';
  if(trait(p)<0||trait(p)!==trait(w.people[0]))return '德性未查明或最高德性不同';
  c.oaths.push(o.id);return done('與'+p.name+'結義，領軍時受到的反擊減少');
 }
 case 'upgrade':{
  const b=s.buildings.find(b=>b.id===o.id);
  if(!b||!['farmland','fishery','market','tavern'].includes(b.kind)||b.progress!==1||b.level===3)return '無法擴建';
  if(s.money<200*b.level)return '金錢不足';
  s.money-=200*b.level;b.level++;b.scale+=1;return done('設施擴建至 '+b.level+' 級');
 }
 case 'draft':{
  if(!has('barracks'))return '請先建成軍營';
  if(c.lastCall===day(w))return '今日已徵兵';
  if(s.food<60||s.money<60)return '徵兵需金、糧各 60';
  if(!s.population)return '寨內無住民';
  const n=Math.min(100,Math.ceil(s.population/5));
  c.lastCall=day(w);c.soldiers+=n;s.food-=60;s.money-=60;return done('徵兵 '+n+' 人');
 }
 case 'train':
  if(!has('training-ground')||(!c.soldiers&&!c.loadouts?.some(u=>u.soldiers)))return '需有練兵場與士兵';
  if(s.food<30||c.morale>=100)return '需糧 30 且士氣未滿';
  s.food-=30;c.morale=Math.min(100,c.morale+15);return done('操練完成，士氣 '+c.morale);
 case 'visit':case 'ally':case 'cancel':{
  const i=o.region;if(!regions[i]||regions[i]===w.site?.region)return '請選其他地區';
  if(o.type==='cancel'){c.treaties[i]=0;c.friends[i]=0;return done('不再與'+regions[i]+'結盟')}
  if(c.treaties[i]>day(w))return '已在盟期內';
  if(o.type==='visit'){
   if(s.money<80||c.friends[i]>=100)return '需金 80 且友好未滿';
   s.money-=80;c.friends[i]+=25;return done('訪問'+regions[i]+'，友好 +25');
  }
  if(c.friends[i]<50)return '友好需達 50';
  c.treaties[i]=day(w)+90;return done('與'+regions[i]+'結盟九個月');
 }
 case 'march':{
  if(c.won||expired(w))return c.won?'已擒高俅':'已過 1128 年期限';
  if(!targets.includes(o.target)||w.title===o.target||c.occupied.includes(o.target))return '請選未佔領的要塞';
  if(c.treaties[regionOf(o.target)]>day(w))return '盟期內不可攻擊';
  if(o.target==='東京'&&((s.fame??0)<1000||o.raid))return '需民望千點取得聖旨，再選佔領';
  const saved=c.loadouts?.find(t=>t.id===o.id);
  const team=o.team??(saved?[saved]:distribute(s,[o.id]));
  const error=checkTeam(s,team);
  if(error)return error;
  const {food,money}=quote(team);
  if(s.food<food||s.money<money)return '需糧 '+food+'、金 '+money;
  s.food-=food;s.money-=money;
  issue(s,team,false);
  const units=team.map(t=>{
   const reserve=Math.floor(Math.max(0,t.soldiers-t.ships)/(w.people[t.id].profession==='船夫'?24:12));
   return {...t,reserve,soldiers:t.soldiers-reserve,range:t.horses>=t.soldiers?1:3,acted:false,boosted:false};
  });
  c.battle={target:o.target,raid:o.raid,enemy:o.target==='東京'?240:45+targets.indexOf(o.target)*2,
   units,round:1,enemyEnergy:100,confused:false};
  return done('進軍'+o.target+'，渡河折兵 '+units.reduce((n,u)=>n+u.reserve,0));
 }
 case 'fight':return fight(w,c,o.move,o.id);
 }
}

export const restGain=(energy:number,u:Unit)=>energy<1?1:u.moved?2:5;
export const costs:Record<Move,number>={
 進軍:0,試探攻擊:5,頑強攻擊:10,果斷突擊:30,圍攻:15,單挑:5,
 普通射擊:10,連續射擊:20,狙擊:30,落石:10,放火:5,妖術:40,
 道符療傷:5,召集士兵:5,使敵混亂:5,休息:0,撤退:0
};
const spells:Partial<Record<Move,number>>={道符療傷:40,召集士兵:60,使敵混亂:100};
export const overcast=(b:Battle)=>b.round%3===0;
export function canAct(w:World,b:Battle,u:Unit,m:Move){
 const p=w.people[u.id],energy=w.state.heroes[u.id].stamina;
 if(!available(u))return '本隊已行動或無兵力';
 if(!moves.includes(m))return '無此軍令';
 if(m==='撤退'||m==='休息')return '';
 if(energy<10||energy<costs[m])return '體力不足，請休息';
 if(m==='進軍'&&u.moved)return '本回合已移動';
 if(m==='進軍'&&u.range===1)return '已經接敵';
 if(['試探攻擊','頑強攻擊','果斷突擊','圍攻','單挑','放火'].includes(m)&&u.range>1)return '請先進軍至近身';
 if(m==='圍攻'&&b.units.filter(a=>a.soldiers&&a.range===1).length<2)return '需兩隊以上貼近敵軍';
 if(['普通射擊','連續射擊','狙擊'].includes(m)&&u.range>Math.min(6,Math.floor(p.skill/15)))return '射程不足';
 if(m==='狙擊'&&p.skill<80||m==='落石'&&p.strength<60||m==='放火'&&p.intelligence<60||m==='妖術'&&p.profession!=='道士')return '能力或職業不符';
 if(m==='妖術'&&u.range>(p.intelligence>=90?5:p.intelligence>=80?3:1))return '妖術距離不足';
 if(m==='使敵混亂'&&!overcast(b))return '陰天才能施放';
 if(u.scrolls<(spells[m]??0))return '本隊道符不足';
 if(m==='召集士兵'&&!u.reserve)return '本隊沒有散兵';
 return '';
}
function fight(w:World,c:Campaign,m:Move,id?:number){
 const b=c.battle;if(!b)return '尚未出征';
 const u=id===undefined&&b.units.length===1?b.units[0]:b.units.find(t=>t.id===id);
 if(!u)return '請選擇出戰好漢';
 const error=canAct(w,b,u,m);if(error)return error;
 const p=w.people[u.id],s=w.state,h=s.heroes[u.id];
 const roll=(s.seed+31*u.id+17*b.round+7*b.enemy+3*moves.indexOf(m))%100;
 const price=spells[m]??0;
 const heal=(n:number)=>h.stamina=Math.min(p.health,h.stamina+n);
 h.stamina-=costs[m];u.scrolls-=price;u.acted=true;
 let message=p.name+' · '+m;
 if(m==='進軍'){
  u.range=Math.max(1,u.range-(u.horses>=u.soldiers?2:1));
  u.moved=true;u.acted=false;message+='，仍可下令'
 }
 else if(m==='休息'){
  const before=h.stamina;
  heal(restGain(before,u));
  message+='，體力 +'+Math.round(h.stamina-before);
 }
 else if(price&&p.intelligence<80&&roll>=p.intelligence+20)message+='失敗';
 else if(m==='道符療傷')heal(35);
 else if(m==='召集士兵'){u.soldiers+=u.reserve;u.reserve=0}
 else if(m==='狙擊'){
  if(roll<p.skill-20){b.enemyEnergy=0;message+='命中'}else message+='落空';
 }else if(m!=='撤退'){
  const melee=['試探攻擊','頑強攻擊','果斷突擊','圍攻','單挑'].includes(m);
  const shot=m==='普通射擊'||m==='連續射擊';
  const power=melee||m==='落石'?p.strength:shot?p.skill:p.intelligence;
  const rate={試探攻擊:.14,頑強攻擊:.26,果斷突擊:.55,圍攻:.65,單挑:.15,普通射擊:.13,
   連續射擊:.08,落石:.18,放火:.12,妖術:.6,使敵混亂:.22}[m];
  const hits=m==='連續射擊'?Math.min(4,1+Math.floor(p.skill/25)):1;
  const attack=power+(c.gifts.includes(u.id)?12:0)+Math.min(u.soldiers,u.weapons)*.25;
  const damage=Math.max(1,Math.floor(attack*rate*(.6+c.morale/100)*(b.confused?2:1)*hits));
  const old=b.enemy;
  b.enemy=Math.max(melee?0:1,b.enemy-damage);
  if(m==='使敵混亂')b.confused=true;
  message+=' −'+(old-b.enemy)+' 兵';
  if(!u.boosted&&melee&&roll<5&&b.enemy){
   u.boosted=true;u.acted=false;heal(40);message+='，士氣大增，可再行動';
  }
 }
 if(b.enemy&&m!=='撤退'){
  if(b.units.some(available))return message;
  const front=b.units.filter(t=>t.soldiers).sort((a,z)=>a.range-z.range||a.id-z.id)[0];
  if(!b.confused&&b.enemyEnergy>=10){
   const lost=Math.min(front.soldiers,Math.ceil((3+b.enemy/18)*(c.oaths.includes(front.id)?.65:1)));
   front.soldiers-=lost;front.reserve+=lost;
   message+='，'+w.people[front.id].name+' 受擊 −'+lost;
  }else{
   message+='，敵未反擊';
   b.enemyEnergy=Math.min(100,b.enemyEnergy+1);b.confused=false;
  }
  if(b.round<30&&b.units.some(t=>t.soldiers)){
   b.round++;
   for(const t of b.units){t.acted=false;t.boosted=false;delete t.moved}
   return message;
  }
 }
 c.loadouts=[...c.loadouts??[],...b.units.map(personal)];
 delete c.battle;
 let result=m==='撤退'?'撤回本寨':'遠征失利';
 if(!b.enemy){
  if(b.raid){s.money+=320;s.food+=350;result='掠得金 320、糧 350'}
  else{c.occupied.push(b.target);result='攻下'+b.target}
  s.fame=(s.fame??0)+(b.raid?20:100);
  if(b.target==='東京'){c.won=true;result='擒獲高俅，奉詔功成'}
 }
 w.note(result);return result;
}
