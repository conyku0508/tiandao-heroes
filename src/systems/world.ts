import {dispatchRoutes} from './routes';
import {replenish,drillStep,type Corps} from './drills';
import {advanceEnvoys} from './envoys';
import {travel} from './roads';
import {fresh} from './campaign';
import {deployed} from './units';
import {practice,trained,type Practice} from './training';
import {company,type Campaign} from './campaign';
import {regionalTile,sites} from '../data/maps/basins';
import {beast,type Beast,suitability} from './duties';
import {fieldDuration} from './activity';
import {marshTile,village} from '../data/maps/marsh';
import {roster,opening,limits,calendar,type Choice,type Person} from '../data/chapters';
import {acceptsResidents,initializeResidents,relocate,settleDay,residentLimit} from './residents';
import {ISLAND_START,ISLAND_HEROES,islandTile} from '../data/maps/island';
import {denseFortressTile,STARTING_BUILDINGS,BRIDGE_GROUPS,sceneryAt} from '../data/maps/denseFortress';
import {qinglingTile,qinglingNaturalTile} from '../data/maps/qingling';
import {SIZE,RULES,definitions,type BuildingKind} from '../data/rules';
export type Tile={x:number;y:number;z:number;kind:'plain'|'forest'|'hill'|'river'|'rock'|'road'};
export type Building={residents:number;id:number;kind:BuildingKind;x:number;y:number;progress:number;scale:number;level:1|2|3};
export type Hero={corps?:Corps;busy?:string;prison?:string;missions?:number;practice?:Practice;recovery?:{until:number;place:string};field?:{animal?:Beast;kind:keyof typeof fieldDuration;tile:number;progress:number};id:number;x:number;y:number;target:number|null;path:number[];stamina:number;status:string};
export type State={campaign?:Campaign;landscape?:string;fame?:number;cleared?:number[];weapons?:number;forgeTicks?:number;version:1;choice?:Choice;mapVersion?:1|2|3|4|5|6;ruleset:string;tick:number;seed:number;money:number;food:number;population:number;satisfaction:number;tax:number;buildings:Building[];heroes:Hero[];nextId:number;log:string[]};
export const index=(x:number,y:number)=>y*SIZE+x;
export function generateMap(version:1|2|3|4|5|6=5,highlands=false):Tile[]{
 if(version===6)return Array.from({length:SIZE*SIZE},(_,i)=>marshTile(i%SIZE,Math.floor(i/SIZE),highlands));
 if(version===5)return Array.from({length:SIZE*SIZE},(_,i)=>islandTile(i%SIZE,Math.floor(i/SIZE)));
 if(version===4)return Array.from({length:SIZE*SIZE},(_,i)=>denseFortressTile(i%SIZE,Math.floor(i/SIZE)));
 if(version===3)return Array.from({length:SIZE*SIZE},(_,i)=>qinglingNaturalTile(i%SIZE,Math.floor(i/SIZE)));
 if(version===2)return Array.from({length:SIZE*SIZE},(_,i)=>qinglingTile(i%SIZE,Math.floor(i/SIZE)));
 return Array.from({length:SIZE*SIZE},(_,i)=>{const x=i%SIZE,y=Math.floor(i/SIZE),noise=((x*73+y*131+x*y*7)%101)/100;
 const river=41+Math.round(Math.sin(y/8)*3),water=Math.abs(x-river)<2;
 const z=x<13?Math.max(1,Math.floor((17-x)/4)):y<12?Math.floor((14-y)/4):0;
 let kind:Tile['kind']=water?'river':z>1?'rock':z?'hill':noise>.74?'forest':'plain';
 if(x>17&&x<38&&y>18&&y<40)kind='plain';
 if(!water&&z===0&&(y===28||x===27))kind='road';
 return {x,y,z,kind};});
}
export const footprint=(kind:BuildingKind)=>['road','fence','bridge','housing'].includes(kind)?1:2;
export class World {
 tiles:Tile[]; state:State;
 people:Person[];
 get site(){
  const o=this.state.choice?opening(this.state.choice):undefined;
  const custom=sites.find(t=>t.title===this.state.landscape);
  return o&&custom?{...o,base:custom.title,region:custom.region}:o;
 }
 get title(){return this.site?.base||this.site?.region||'青嶺寨';}
 get facilityLimit(){return sites.find(t=>t.title===this.title)?.limit??limits[this.title]??RULES.facilityLimit;}
 get date(){return this.state.choice?calendar(this.state.choice,this.state.tick):undefined;}
 constructor(state?:State,start:4|5=5,choice=state?.choice,custom?:string){
 this.people=(state?company(state):roster(choice)).map((p,i)=>trained(p,state?.heroes[i]));
 const site=choice?opening(choice):undefined;
 const landscape=state?state.landscape:site?custom||site.base||site.region:undefined;
 const highlands=landscape?/山$|瓦罐寺/.test(landscape):!!site&&['少華山','二龍山','芒碣山'].includes(site.base);
 const version=state?(state.mapVersion??1):choice?6:start;
 this.tiles=landscape?Array.from({length:SIZE*SIZE},(_,i)=>regionalTile(landscape,i%SIZE,Math.floor(i/SIZE))):generateMap(version,highlands);
 for(const i of state?.cleared??[])if(this.tiles[i]?.kind==='forest')this.tiles[i].kind='plain';
 this.state=state??{version:1,mapVersion:version,...(landscape?{landscape}:{}),...(choice?{choice}:{}),ruleset:RULES.version,tick:0,seed:108,money:2400,food:1600,population:240,satisfaction:82,tax:15,buildings:[],heroes:this.people.map((d,id)=>({id,x:26+(id%4),y:29+Math.floor(id/4),target:null,path:[],stamina:d.health,status:'待命'})),nextId:1,log:['青嶺寨初立。選一片空地，擴建耕地。']};
 if(!state&&choice){
  const s=this.state;
  if(choice.period===2&&choice.leader==='宋江'){s.money=10000;s.food=20000;}
  s.log=[choice.leader+'率眾駐紮'+this.title+'。'];
  for(const [kind,x,y] of village(highlands,choice.period===2)){
   s.buildings.push({residents:0,id:s.nextId++,kind,x,y,progress:1,scale:1,level:1});
  }
  const startTiles=this.tiles.filter(t=>['plain','road'].includes(t.kind)&&!this.at(t.x,t.y))
    .sort((a,b)=>Math.hypot(a.x-30,a.y-28)-Math.hypot(b.x-30,b.y-28));
  // Spread large parties along both banks, keeping the central road open.
  const spaced=startTiles.filter(t=>(t.x+t.y)%3===1&&t.x%2===0&&!s.buildings.some(b=>{
   const dx=t.x-b.x,dy=t.y-b.y;
   return dx+dy<1&&dx+dy>=-3&&Math.abs(dx-dy)<=1;
  }));
  s.heroes.forEach((h,id)=>{const t=spaced[id];h.x=t.x;h.y=t.y;});
  initializeResidents(s);
  return;
 }
 if(!state){for(const [kind,x,y] of start===5?ISLAND_START:STARTING_BUILDINGS)this.state.buildings.push({residents:0,id:this.state.nextId++,kind,x,y,progress:1,scale:1,level:1});
 if(start===4)for(const group of BRIDGE_GROUPS)for(let y=group.y;y<group.y+group.height;y++)for(let x=group.x;x<group.x+group.width;x++)this.state.buildings.push({residents:0,id:this.state.nextId++,kind:'bridge',x,y,progress:1,scale:1,level:1});
 this.state.heroes.forEach((h,i)=>{const positions=start===5?ISLAND_HEROES:[[28,27],[24,27],[31,23],[37,29],[25,37],[29,36],[37,37],[31,39]];[h.x,h.y]=positions[i];});initializeResidents(this.state);}}

 tile(x:number,y:number){return this.tiles[index(x,y)];}
 at(x:number,y:number){return this.state.buildings.find(b=>x>=b.x&&x<b.x+footprint(b.kind)&&y>=b.y&&y<b.y+footprint(b.kind));}
 note(s:string){this.state.log.unshift(s);this.state.log=this.state.log.slice(0,30);}
 canBuild(kind:BuildingKind,x:number,y:number):string|null {
 const n=footprint(kind);if(x<0||y<0||x+n>SIZE||y+n>SIZE)return '超出山寨邊界';
 if(this.state.buildings.filter(b=>footprint(b.kind)>1).length>=this.facilityLimit&&n>1)return '主要設施容量已滿';
 const z=this.tile(x,y).z;
 for(let yy=y;yy<y+n;yy++)for(let xx=x;xx<x+n;xx++){
 const t=this.tile(xx,yy);if(this.state.mapVersion===4&&sceneryAt(xx,yy)?.blocking)return '此處已有寨牆或景觀院落';if(this.state.heroes.some(h=>h.field?.tile===index(xx,yy)))return '林地作業中';
 if(this.at(xx,yy))return '地塊已有建築';if(t.z!==z)return '需要平坦的同高地塊';
 if(!(definitions[kind].terrain as readonly string[]).includes(t.kind))return t.kind==='forest'?'選好漢 → 整地 → 點林地':'地形不適合';
 if(this.state.campaign?.roads?.visitors.some(v=>v.x===xx&&v.y===yy))return "訪客在此";if(this.state.heroes.some(h=>h.x===xx&&h.y===yy))return '好漢正在此處，請換一個位置';}
 if(kind==='fishery'&&!this.near(x,y,'river',2))return '漁場必須鄰近河流';
 if(this.state.money<definitions[kind].cost)return '金錢不足';return null;
 }
 near(x:number,y:number,kind:string,r=2){return this.tiles.some(t=>t.kind===kind&&Math.abs(t.x-x)<=r&&Math.abs(t.y-y)<=r);}
 build(kind:BuildingKind,x:number,y:number){const error=this.canBuild(kind,x,y);if(error)return error;this.state.money-=definitions[kind].cost;this.state.buildings.push({residents:0,id:this.state.nextId++,kind,x,y,progress:0,scale:1,level:1});this.note(`${definitions[kind].name}已規劃，請指派好漢施工。`);return null;}
 walkable(x:number,y:number){if(x<0||y<0||x>=SIZE||y>=SIZE)return false;const t=this.tile(x,y),b=this.at(x,y);return !(this.state.mapVersion===4&&sceneryAt(x,y)?.blocking)&&t.kind!=='rock'&&(!b||b.kind==='road'||(b.kind==='bridge'&&b.progress===1));}
 path(h:Pick<Hero,"x"|"y">,tx:number,ty:number):number[]|null {
 const start=index(h.x,h.y),goal=index(tx,ty);if(!this.walkable(tx,ty))return null;
 const open=new Set([start]),cost=new Map([[start,0]]),prev=new Map<number,number>();
 while(open.size){let current=-1,best=Infinity;for(const i of open){const estimate=cost.get(i)!+Math.abs(i%SIZE-tx)+Math.abs(Math.floor(i/SIZE)-ty);if(estimate<best){best=estimate;current=i;}}if(current===goal){const path:number[]=[];while(current!==start){path.unshift(current);current=prev.get(current)!;}return path;}
 open.delete(current);const x=current%SIZE,y=Math.floor(current/SIZE);
 for(const [xx,yy] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){if(!this.walkable(xx,yy)||Math.abs(this.tile(xx,yy).z-this.tile(x,y).z)>1)continue;const i=index(xx,yy),t=this.tile(xx,yy),bridge=this.at(xx,yy)?.kind==='bridge';const next=cost.get(current)!+(t.kind==='river'&&!bridge?5:t.kind==='forest'?3:1);if(next<(cost.get(i)??Infinity)){cost.set(i,next);prev.set(i,current);open.add(i);}}
 }return null;
 }
 assign(ids:number[],buildingId:number){const b=this.state.buildings.find(b=>b.id===buildingId);if(!b)return '建築不存在';let assigned=0;
 const workers=ids.map(id=>this.state.heroes[id]).filter(h=>h&&!h.busy&&!h.recovery&&!deployed(this.state,h.id));
 const n=footprint(b.kind),candidates:number[][]=[];for(let j=0;j<n;j++)candidates.push([b.x-1,b.y+j],[b.x+n,b.y+j],[b.x+j,b.y-1],[b.x+j,b.y+n]);
 const route=dispatchRoutes(this,workers,candidates);
 for(const h of workers){const best=route(h);if(best){delete h.field;h.target=b.id;h.path=best;h.status=best.length?'前往工作':'工作';assigned++;}}
 this.note(`${assigned} 位好漢已接令。`);return assigned?null:'無法到達建築附近';}
 demolish(id:number){const b=this.state.buildings.find(b=>b.id===id);if(!b||b.kind==='headquarters')return '聚義堂不能拆除';const group=this.state.mapVersion===4&&b.kind==='bridge'?BRIDGE_GROUPS.find(g=>b.x>=g.x&&b.x<g.x+g.width&&b.y>=g.y&&b.y<g.y+g.height):null;const removed=new Set(this.state.buildings.filter(item=>item.id===id||(group&&item.kind==='bridge'&&item.x>=group.x&&item.x<group.x+group.width&&item.y>=group.y&&item.y<group.y+group.height)).map(item=>item.id));this.state.buildings=this.state.buildings.filter(item=>!removed.has(item.id));for(const h of this.state.heroes)if(h.target!==null&&removed.has(h.target)){h.target=null;h.path=[];h.status='待命';}relocate(this.state);this.note(b.residents?'設施拆除，住民轉往其他設施，未安置者將逐日外流。':'設施已拆除。');return null;}
 rest(id:number){const h=this.state.heroes.find(h=>h.id===id);if(h&&!h.busy&&!h.recovery&&!deployed(this.state,id)){delete h.field;h.target=null;h.path=[];h.status='休息';}}
 fieldOrder(id:number,kind:keyof typeof fieldDuration,x:number,y:number){
  if(deployed(this.state,id))return '此人正在出征';
  const h=this.state.heroes[id],tile=index(x,y);
  if(h?.busy)return h.status;
  if(h?.recovery)return '療傷中，暫不能接令';
  if(!h||!this.walkable(x,y)||this.tile(x,y).kind!=='forest'||this.at(x,y))return '請選擇可到達的空閒林地';
  if(this.state.heroes.some(a=>a.id!==id&&a.field?.tile===tile))return '已有好漢在此作業';
  const path=this.path(h,x,y);
  if(!path)return '無法抵達這片林地';
  h.field={kind,tile,progress:0,...(kind==='hunt'?{animal:beast(this,tile)}:{})};
  h.path=path;h.target=null;h.status=kind==='hunt'?'前往狩獵':'前往整地';
  return null;
 }
 private workField(h:Hero){
  const task=h.field!,s=this.state;
  if(h.stamina<10){h.status='休息';h.stamina+=.4;return;}
  h.stamina-=.04;
  h.status=task.kind==='clear'?'整地':task.progress<72?'狩獵':'搏獸';
  if(++task.progress<fieldDuration[task.kind])return;
  const name=this.people[h.id].name;
  if(task.kind==='clear'){
   this.tiles[task.tile].kind='plain';
   (s.cleared??=[]).push(task.tile);
   this.note(name+'已將林地整為平地。');
  }else{
   const animal=task.animal??beast(this,task.tile);
   const power=this.people[h.id].strength*.75+h.stamina*.25;
   const roll=(s.seed+task.tile*17+s.tick*13+h.id*31)%100;
   const threshold={狼:39,熊:65,虎:75}[animal];
   if(power+roll*.48-24<threshold){
    delete h.field;this.injure(h);return;
   }
   const food={狼:18,熊:42,虎:55}[animal],gain={狼:1,熊:2,虎:3}[animal];
   s.food+=food;s.fame=(s.fame??0)+gain;
   this.note(name+'獵得'+animal+'，糧食 +'+food+'，民望 +'+gain+'。');
  }
  delete h.field;h.status='待命';
 }
 injure(h:Hero){
  const s=this.state;
  const doctors=s.heroes.filter(d=>d!==h&&!d.recovery&&this.people[d.id].profession==='醫生');
  const clinics=s.buildings.filter(b=>b.kind==='clinic'&&b.progress===1);
  const places=clinics.flatMap(b=>[[b.x-1,b.y],[b.x+2,b.y],[b.x,b.y-1],[b.x,b.y+2]]);
  const route=(list:number[][])=>list.map(([x,y])=>this.path(h,x,y)).filter((p):p is number[]=>!!p).sort((a,b)=>a.length-b.length)[0];
  const clinic=route(places),doctor=doctors.length>0;
  const path=clinic??route(doctors.map(d=>[d.x,d.y]));
  const days=clinic&&doctor?1:path?2:5,place=clinic?'醫館':path?'醫生處':'原地';
  h.path=path??[];h.target=null;delete h.field;
  h.recovery={until:s.tick+days*RULES.dayTicks,place};
  h.status='療傷';h.stamina=1;
  this.note(this.people[h.id].name+'狩獵負傷，'+place+'療傷 '+days+' 日。');
 }
 setTax(value:number){this.state.tax=Math.max(0,Math.min(50,value));}
 capacity(){return this.state.buildings.filter(acceptsResidents).length*residentLimit;}
 fertility(x:number,y:number){
  const t=this.tile(x,y);
  if(!t||!['plain','hill'].includes(t.kind))return 0;
  const soil=75+Math.round(10*Math.sin(x*.27)+7*Math.cos(y*.37));
  return Math.min(100,soil+(this.near(x,y,'river',3)?12:0)-(t.kind==='hill'?15:0));
 }
 siteBonus(kind:BuildingKind,x:number,y:number){
  const market=kind==='farmland'&&this.state.buildings.some(m=>m.kind==='market'&&m.progress===1&&Math.abs(m.x-x)<=4&&Math.abs(m.y-y)<=4);
  const road=(kind==='tavern'||kind==='market')&&
   [[-1,0],[-1,1],[2,0],[2,1],[0,-1],[1,-1],[0,2],[1,2]].some(([dx,dy])=>{
    const xx=x+dx,yy=y+dy;
    if(xx<0||xx>=SIZE||yy<0||yy>=SIZE)return false;
    const b=this.at(xx,yy);
    return this.tile(xx,yy).kind==='road'||(b?.kind==='road'&&b.progress===1);
   });
  const fertility=kind==='farmland'?Math.round((this.fertility(x,y)+this.fertility(x+1,y)+this.fertility(x,y+1)+this.fertility(x+1,y+1))/4):0;
  return {market,road,fertility};
 }
 yield(b:Building){
  if(!acceptsResidents(b))return 0;
  const {market,road,fertility}=this.siteBonus(b.kind,b.x,b.y);
  const base=b.kind==='farmland'?400*fertility/100:b.kind==='fishery'?240:160*this.state.tax/15;
  return Math.floor(base*b.scale*(market?1.25:1)*(road?1.15:1));
 }
 advance(ticks:number){for(let i=0;i<ticks;i++)this.step();}
 step(){const s=this.state;if(s.campaign?.battle)return;s.tick++;
 if(s.choice){s.campaign??=fresh();travel(this);advanceEnvoys(this);drillStep(this)}
 for(const h of s.heroes){
 if(h.busy&&!h.path.length)continue;
 if(h.recovery){
  const left=h.recovery.until-s.tick;
  if(left<=0){delete h.recovery;h.stamina=this.people[h.id].health;h.status='待命';h.path=[];continue;}
  h.status=(h.path.length?'就醫':h.recovery.place+'療傷')+Math.ceil(left/RULES.dayTicks)+'日';
  if(s.tick%2===0&&h.path.length){
   const t=this.tiles[h.path.shift()!];
   if(this.walkable(t.x,t.y)){h.x=t.x;h.y=t.y;}
   else h.path=[];
  }
  continue;
 }
 if(h.path.length){if(s.tick%2===0){const next=h.path[0],x=next%SIZE,y=Math.floor(next/SIZE);if(!this.walkable(x,y)){const target=h.target;delete h.field;h.path=[];h.target=null;h.status='道路受阻';if(target)this.assign([h.id],target);continue;}if(this.tile(x,y).kind==='river'&&!this.at(x,y)&&s.tick%6!==0)continue;h.path.shift();h.x=x;h.y=y;h.status=this.tile(x,y).kind==='river'&&!this.at(x,y)?'乘船':h.busy==='說客'?'前往邀請':h.busy==='操練'?'前往練兵場':'前往工作';}continue;}
 if(h.field){this.workField(h);continue;}
 const b=s.buildings.find(b=>b.id===h.target);if(!b){h.status='待命';h.stamina=Math.min(this.people[h.id].health,h.stamina+.04);continue;}
 if(h.stamina<10){h.status='休息';h.stamina+=.4;continue;}h.status='工作';h.stamina=Math.max(0,h.stamina-.015);const def=this.people[h.id],{fit,stat,role,value}=suitability(this,h,b);
 if(s.choice){
  replenish(this,h);
  if(practice(def,h,stat))this.note(def.name+' '+({strength:'臂力',skill:'技能',intelligence:'智力'}[stat])+'修習至 '+def[stat]);
  if(b.progress===1&&role===def.profession&&practice(def,h,'rank'))
   this.note(def.name+' '+def.profession+' 升至 '+def.rank+' 級');
 }
 if(b.progress<1){b.progress=Math.min(1,b.progress+(1+def.strength/100)/(definitions[b.kind].days*RULES.dayTicks));if(b.progress===1){relocate(s);this.note(`${definitions[b.kind].name}完工。`);}}else {
  b.scale=Math.min(b.level*2,b.scale+(fit?.002:.001)*(s.choice ? .75+value/200 : 1));
  if(b.kind==='barracks'){
   s.forgeTicks=(s.forgeTicks??0)+1;
   if(s.forgeTicks===RULES.dayTicks){
    s.forgeTicks=0;s.weapons=(s.weapons??0)+1;this.note('軍營鍛成一件兵器。');
   }
  }
 }}
 if(s.tick%RULES.dayTicks===0){const day=s.tick/RULES.dayTicks;settleDay(s);
 for(const b of s.buildings){if(b.progress!==1)continue;b.scale=Math.min(b.level*2,b.scale+.0005*(acceptsResidents(b)?b.residents/120:s.population/240));const period=b.kind==='farmland'?RULES.harvestDays:RULES.seasonDays;if(day%period===0){if(['farmland','fishery'].includes(b.kind)){const amount=this.yield(b);s.food+=amount;this.note(`${definitions[b.kind].name}收成 +${amount} 糧食。`);}if(['market','tavern'].includes(b.kind)){const amount=this.yield(b);s.money+=amount;this.note(`${definitions[b.kind].name}季稅 +${amount} 金錢。`);}}}
 }
 }
}
