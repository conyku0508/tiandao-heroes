import {names} from '../systems/roads';
import {arms} from '../systems/drills';
import {loot,missions} from '../systems/envoys';
import {company} from '../systems/campaign';
import {sites} from '../data/maps/basins';
import {RULES,SIZE} from '../data/rules';
import type {State} from '../systems/world';

export function checkSociety(s:State){
 const c=s.campaign;
 if(!c)return;
 const check=(ok:unknown)=>{if(!ok)throw Error('遊歷、出使或練兵紀錄損毀')};
 const num=(i:number,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(i)&&i>=0&&i<=max;
 const busy=new Set<number>();
 function claim(id:number,role:string){
  check(num(id)&&!busy.has(id)&&s.heroes[id]?.busy===role);busy.add(id);
 }
 const r=c.roads;
 if(r){
  const all=[...company(s).map(p=>p.name),...Object.keys(r.locations)];
  check(num(r.random,4294967295)&&new Set(all).size===names.size&&all.length===names.size&&all.every(n=>names.has(n)));
  check(Object.values(r.locations).every(t=>sites.some(p=>p.title===t||p.region===t)));
  check(Array.isArray(r.visitors)&&r.visitors.length<=3&&new Set(r.visitors.map(v=>v.name)).size===r.visitors.length);
  for(const v of r.visitors){
   check(Object.hasOwn(r.locations,v.name)&&num(v.x,SIZE-1)&&num(v.y,SIZE-1)&&num(v.talk,19)&&num(v.building)&&num(v.leave)&&
    Array.isArray(v.path)&&v.path.every(i=>num(i,SIZE*SIZE-1)));
   if(v.agent!==undefined)claim(v.agent,'說客');
  }
 }
 check(num(c.treasures??0));
 for(const [town,f] of Object.entries(c.forts??{})){
  check(sites.some(t=>t.title===town)&&num(f.friends,100)&&num(f.sleep,3)&&num(f.treaty)&&
   Object.keys(loot).every(k=>num(f.stock[k as keyof typeof loot]))&&Array.isArray(f.staff)&&
   new Set(f.staff).size===f.staff.length&&f.staff.every(n=>r?.locations[n]===town));
  const m=f.mission;
  if(m){
   check(!c.occupied.includes(town)&&m.town===town&&Object.hasOwn(missions,m.task)&&Object.hasOwn(loot,m.item)&&num(m.until)&&m.until>s.tick);
   claim(m.id,'出使');
  }
 }
 for(const t of c.drills??[]){
  check(arms.includes(t.arm)&&num(t.ground)&&num(t.elapsed,RULES.dayTicks-1));
  claim(t.id,'操練');
 }
 for(const h of s.heroes){
  if(h.prison!==undefined){check(sites.some(t=>t.title===h.prison));claim(h.id,'被俘')}
  check(!!h.busy===busy.has(h.id)&&num(h.missions??0));
  const a=h.corps;
  if(a)check(num(a.ideal,1000)&&num(a.work,RULES.dayTicks-1)&&num(a.morale,100)&&arms.every(k=>num(a[k],100)));
 }
}
