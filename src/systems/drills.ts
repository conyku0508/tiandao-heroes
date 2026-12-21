import type {Hero,World} from './world';
import {RULES} from '../data/rules';
import {idle} from './roads';
export const arms=['步兵','騎兵','水兵'] as const;
export type Arm=typeof arms[number];
export type Corps={ideal:number;morale:number;work:number}&Record<Arm,number>;
export type Drill={id:number;arm:Arm;ground:number;elapsed:number};
export const baseline=(morale:number):Corps=>({ideal:0,morale,work:0,步兵:0,騎兵:0,水兵:0});
export function corps(w:World,id:number){
 return w.state.heroes[id].corps??=baseline(w.state.campaign!.morale);
}
// Accumulate actual work time. Idle and travel never count as work.
export function replenish(w:World,h:Hero){
 const a=h.corps,s=w.state,c=s.campaign!;
 if(!a?.ideal||!s.population)return;
 const team=c.loadouts??=[],u=team.find(t=>t.id===h.id);
 if((u?.soldiers??0)>=a.ideal)return;
 if(++a.work<RULES.dayTicks)return;
 a.work=0;
 const t=u??{id:h.id,soldiers:0,weapons:0,horses:0,ships:0,scrolls:0};
 if(!u)team.push(t);
 const n=Math.min(a.ideal-t.soldiers,20,Math.ceil(s.population/50));
 t.soldiers+=n;w.note(w.people[h.id].name+' 工作募兵 +'+n+'，現有 '+t.soldiers);
}
export function train(w:World,id:number,arm:Arm){
 const s=w.state,c=s.campaign!,h=s.heroes[id];
 if(!idle(h)||!c.loadouts?.some(u=>u.id===id&&u.soldiers))return '請先配兵並讓好漢待命';
 if(s.food<30)return '需糧 30';
 const queue=c.drills??=[];
 const count=(id:number)=>queue.filter(t=>t.ground===id).length;
 const grounds=s.buildings.filter(t=>t.kind==='training-ground'&&t.progress===1).sort((a,b)=>count(a.id)-count(b.id));
 for(const g of grounds){
  if(w.assign([id],g.id))continue;
  h.busy='操練';h.status='前往練兵場';s.food-=30;
  queue.push({id,ground:g.id,arm,elapsed:0});
  return w.people[id].name+' 已加入'+arm+'操練隊列';
 }
 return '需要可到達的練兵場';
}
export function drillStep(w:World){
 const s=w.state,c=s.campaign!,used=new Set<number>();
 for(const t of [...c.drills??[]]){
  const h=s.heroes[t.id];
  if(h.target===t.ground){
   const waiting=used.has(t.ground);used.add(t.ground);
   if(h.path.length)continue;
   if(waiting){h.status='候訓';continue}
   h.status='操練';
   if(++t.elapsed<RULES.dayTicks)continue;
   const a=corps(w,t.id);
   a.morale=Math.min(100,a.morale+15);a[t.arm]=Math.min(100,a[t.arm]+10);
   w.note(w.people[t.id].name+' 完訓，士氣 '+a.morale+' · '+t.arm+' '+a[t.arm]);
  }else{s.food+=30;w.note('操練中止，退還糧 30')}
  h.target=null;h.path=[];h.status='待命';delete h.busy;
  c.drills!.splice(c.drills!.indexOf(t),1);
 }
}
