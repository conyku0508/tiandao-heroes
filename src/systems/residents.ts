import type {Building,State} from './world';
import type {BuildingKind} from '../data/rules';

export const residentLimit=1000;
export const professions:Partial<Record<BuildingKind,string>>={
 farmland:'村民',fishery:'船夫',market:'商人',tavern:'酒商'
};
export const acceptsResidents=(b:Building)=>b.progress===1 && !!professions[b.kind];
export const settled=(s:State)=>s.buildings.reduce((sum,b)=>sum+b.residents,0);

// The total includes people awaiting relocation. Allocation is deterministic
// even when older saves contain more people than the new sites can admit.
export function relocate(s:State){
 let pending=s.population-settled(s);
 const sites=s.buildings.filter(acceptsResidents).sort((a,b)=>a.residents-b.residents||a.id-b.id);
 for(let i=0;i<sites.length&&pending>0;i++){
  const b=sites[i];
  const count=Math.min(residentLimit-b.residents,Math.ceil(pending/(sites.length-i)));
  b.residents+=count;pending-=count;
 }
 // A full site can leave an earlier site with unused room.
 for(const b of sites){
  if(!pending)break;
  const count=Math.min(residentLimit-b.residents,pending);
  b.residents+=count;pending-=count;
 }
}
export function initializeResidents(s:State){
 for(const b of s.buildings)b.residents=0;
 relocate(s);
}
export function dailyFood(s:State){return Math.ceil(s.population/80)}
export function populationDay(s:State){
 const food=Math.max(0,s.food-dailyFood(s));
 const satisfaction=food===0?Math.max(0,s.satisfaction-2):Math.min(100,s.satisfaction+(s.tax>25?-1:.2));
 const capacity=s.buildings.filter(acceptsResidents).length*residentLimit;
 const cause=food===0?'缺糧':s.population>capacity?'缺少安置設施':s.tax>25?'稅率偏高':satisfaction<=60?'民心偏低':s.population===capacity?'設施已滿':'糧足民安';
 const delta=food===0?-Math.min(4,s.population):
  s.population>capacity?-Math.min(4,s.population-capacity):
  satisfaction>60&&s.tax<=25?Math.min(2,capacity-s.population):0;
 return {food,satisfaction,delta,cause};
}
export function settleDay(s:State){
 const {food,satisfaction,delta}=populationDay(s);
 s.food=food;s.satisfaction=satisfaction;s.population+=delta;
 // Departures draw from unplaced people first, then the largest households.
 let loss=settled(s)-s.population;
 if(loss>0){
  for(const b of [...s.buildings].sort((a,b)=>b.residents-a.residents)){
   const n=Math.min(b.residents,loss);b.residents-=n;loss-=n;
   if(!loss)break;
  }
 }
 relocate(s);
 // Provisional: staffed sites draw more new residents, without adding
 // inhabitants to the total a second time.
 if(delta>0){
  const sites=s.buildings.filter(acceptsResidents);
  const targets=new Set(s.heroes.filter(h=>h.status==='工作').map(h=>h.target));
  const donor=sites.filter(b=>!targets.has(b.id)&&b.residents>1).sort((a,b)=>b.residents-a.residents)[0];
  const recipient=sites.filter(b=>targets.has(b.id)&&b.residents<residentLimit).sort((a,b)=>a.residents-b.residents)[0];
  if(donor&&recipient&&donor.residents>recipient.residents){donor.residents--;recipient.residents++;}
 }
}
