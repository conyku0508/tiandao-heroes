import {catalogue,type Person} from '../data/chapters';
import {sites} from '../data/maps/basins';
import {RULES,SIZE} from '../data/rules';
import type {World,Hero} from './world';

export const register=catalogue();
export const names=new Map(register.map(p=>[p.name,p]));
export type Visitor={name:string;x:number;y:number;path:number[];building:number;leave:number;agent?:number;talk:number};
export type Roads={locations:Record<string,string>;visitors:Visitor[];random:number};
export function roll(r:Roads,n:number){
 r.random=(Math.imul(1664525,r.random)+1013904223)>>>0;
 return Math.floor(r.random/4294967296*n);
}
export function roads(w:World){
 const c=w.state.campaign!;
 if(!c.roads){
  const r:Roads={random:w.state.seed,locations:{},visitors:[]};
  const own=new Set(w.people.map(p=>p.name));
  for(const p of register)if(!own.has(p.name))r.locations[p.name]=sites[roll(r,sites.length)].title;
  c.roads=r;
 }
 return c.roads;
}
export function enlist(w:World,name:string,x:number,y:number){
 const s=w.state,c=s.campaign!,p=names.get(name)!;
 if(!p||w.people.some(a=>a.name===name))return;
 delete roads(w).locations[name];
 c.recruits.push(name);w.people.push({...p});
 s.heroes.push({id:s.heroes.length,x,y,stamina:p.health,path:[],status:'待命',target:null});
}
export function idle(h:Hero){
 return h&&!h.busy&&!h.recovery&&!h.field&&!h.path.length&&h.target===null;
}
export function appeal(w:World,id:number,name:string){
 const chief=w.people[0],agent=w.people[id],guest=names.get(name)!;
 const fit=(p:Person)=>['honour','kindness','bravery'].reduce((score,key)=>{
  const k=key as 'honour'|'kindness'|'bravery';
  return score-Math.abs((p[k]??50)-(guest[k]??50))/3;
 },100);
 return Math.round(Math.min(95,Math.max(5,-35+fit(chief)*.25+fit(agent)*.35+
  (chief.kindness??50)*.25+agent.intelligence*.2+Math.min(30,(w.state.fame??0)/25)+
  (agent.profession===guest.profession?10:0))));
}
export function invite(w:World,id:number,name:string){
 const s=w.state,v=roads(w).visitors.find(v=>v.name===name),h=s.heroes[id];
 if(!v||v.path.length||v.agent!==undefined)return '請等訪客抵達，且勿重複派人';
 if(!idle(h))return '請派待命好漢';
 const route=[[1,0],[-1,0],[0,1],[0,-1],[0,0]].map(([dx,dy])=>w.path(h,v.x+dx,v.y+dy))
  .filter((p):p is number[]=>!!p).sort((a,b)=>a.length-b.length)[0];
 if(!route)return '無路可達';
 h.path=route;h.busy='說客';h.status='前往邀請';v.agent=id;
 return w.people[id].name+' 已接令，關閉指令後啟動時間赴約';
}
function arrive(w:World,r:Roads){
 const s=w.state;
 const venues=s.buildings.filter(b=>b.progress===1&&['market','tavern'].includes(b.kind));
 if(!venues.length||r.visitors.length>=3)return;
 const local=Object.keys(r.locations).filter(n=>r.locations[n]===w.title&&!r.visitors.some(v=>v.name===n));
 if(!local.length)return;
 const name=local[roll(r,local.length)],b=venues[roll(r,venues.length)];
 const entries=w.tiles.filter(t=>Math.abs(t.x-b.x)+Math.abs(t.y-b.y)===10&&t.kind==='plain'&&w.walkable(t.x,t.y));
 if(!entries.length)return;
 const {x,y}=entries[roll(r,entries.length)];
 const edge=[[0,-1],[1,-1],[2,0],[2,1],[1,2],[0,2],[-1,1],[-1,0]];
 const offset=roll(r,8);
 for(let i=0;i<8;i++){
  const [dx,dy]=edge[(offset+i)%8],tx=b.x+dx,ty=b.y+dy;
  if(r.visitors.some(v=>(v.path.at(-1)??v.y*SIZE+v.x)===ty*SIZE+tx))continue;
  const path=w.path({x,y},tx,ty);
  if(!path)continue;
  r.visitors.push({name,x,y,path,building:b.id,leave:s.tick+RULES.dayTicks*3,talk:0});
  w.note(name+' 入寨，前往'+(b.kind==='market'?'市場經商':'酒館飲酒'));
  return;
 }
}
export function travel(w:World){
 const s=w.state,r=roads(w);
 if(s.tick%RULES.dayTicks===1){
  const held=new Set(r.visitors.map(v=>v.name));
  for(const [name,place] of Object.entries(r.locations)){
   if(held.has(name)||s.campaign?.forts?.[place]?.staff.includes(name)||s.campaign?.forts?.[place]?.sleep)continue;
   if(roll(r,100)<Math.min(12,1+(s.fame??0)/100))r.locations[name]=w.title;
   else if(roll(r,100)<40)r.locations[name]=sites[roll(r,sites.length)].title;
  }
  arrive(w,r);
 }
 for(const v of [...r.visitors]){
  const h=v.agent===undefined?undefined:s.heroes[v.agent];
  const next=w.tiles[v.path[0]];
  const gone=!s.buildings.some(b=>b.id===v.building)||s.tick>=v.leave||(next&&!w.walkable(next.x,next.y));
  if(!gone){
   if(next){
    if(s.tick%2===0){v.path.shift();v.x=next.x;v.y=next.y}
    continue;
   }
   if(!h||h.path.length)continue;
   if(Math.abs(h.x-v.x)+Math.abs(h.y-v.y)<=1){
    h.status='勸說中';
    if(++v.talk<20)continue;
    if(roll(r,100)<appeal(w,h.id,v.name)){
     enlist(w,v.name,v.x,v.y);w.note(w.people[h.id].name+' 說服 '+v.name+' 加入');
    }else w.note(v.name+' 婉拒邀請，離寨遊歷');
   }else w.note('未能與 '+v.name+' 會面');
  }else w.note(v.name+' 已離寨');
  if(h){delete h.busy;h.path=[];h.status='待命'}
  if(r.locations[v.name])r.locations[v.name]=sites.filter(t=>t.title!==w.title)[roll(r,sites.filter(t=>t.title!==w.title).length)].title;
  r.visitors.splice(r.visitors.indexOf(v),1);
 }
}
