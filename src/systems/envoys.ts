import {sites} from '../data/maps/basins';
import {RULES} from '../data/rules';
import {roads,roll,idle,enlist} from './roads';
import type {World} from './world';

export const missions={親善:1,結盟:2,解盟:2,索討:2,挑釁:2,威壓:2,竊盜:1,迷魂藥:2,營救:3};
export const loot={treasure:'寶物',money:'黃金',weapons:'武器',ships:'軍船',horses:'軍馬',scrolls:'道符',food:'糧食'};
export type Task=keyof typeof missions;
export type Item=keyof typeof loot;
export type Mission={type:'send';id:number;town:string;task:Task;item:Item};
export type Fort={staff:string[];friends:number;treaty:number;sleep:number;stock:Record<Item,number>;mission?:Mission&{until:number};provoked?:boolean};
export const today=(w:World)=>Math.floor(w.state.tick/RULES.dayTicks);
export function fort(w:World,town:string){
 const c=w.state.campaign!,place=sites.find(t=>t.title===town)!;
 const index=[...new Set(sites.map(t=>t.region))].indexOf(place.region);
 return (c.forts??={})[town]??={friends:c.friends[index],treaty:c.treaties[index],sleep:0,
  staff:c.occupied.includes(town)?[]:locals(w,town).slice(0,3),stock:{treasure:2,money:400,food:500,weapons:60,ships:40,horses:40,scrolls:80}};
}
export function locals(w:World,town:string){
 return Object.entries(roads(w).locations).filter(([,t])=>t===town).map(([n])=>n);
}
export const trade=(task:Task)=>['竊盜','迷魂藥','營救'].includes(task)?'盜賊':'學士';
export function level(w:World,id:number,task:Task){
 const p=w.people[id],role=trade(task);
 const base=p.profession===role?p.rank??1:p.second?.startsWith(role)?Number(p.second.split(' ')[1]):0;
 return base?Math.min(5,base+Math.floor((w.state.heroes[id].missions??0)/2)):0;
}
export function odds(w:World,m:Mission){
 const p=w.people[m.id],f=fort(w,m.town);
 if(['親善','解盟','結盟','挑釁'].includes(m.task))return 100;
 const power=(w.state.campaign!.loadouts??[]).reduce((s,u)=>s+u.soldiers,0);
 const bonus=m.task==='威壓'?Math.min(45,power/100+(w.state.fame??0)/25)-25:m.task==='索討'?f.friends/3:0;
 return Math.round(Math.min(95,Math.max(5,p.intelligence*.55+level(w,m.id,m.task)*9+bonus)));
}
export function send(w:World,m:Mission){
 const {town,task,id,item}=m,s=w.state,c=s.campaign!,h=s.heroes[id];
 if(!sites.some(t=>t.title===town)||town===w.title||c.occupied.includes(town))return '請選其他勢力';
 if(!idle(h))return '使者須待命';
 const f=fort(w,town),ally=f.treaty>today(w);
 if(f.mission)return '已有使者在途';
 if(level(w,id,task)<missions[task])return '需要 '+trade(task)+' '+missions[task]+' 級';
 if(task==='結盟'&&f.friends<50)return '友好需達 50';
 if(task==='解盟'&&!ally)return '尚未結盟';
 if(ally&&!['親善','解盟','索討','營救'].includes(task))return '盟期內不可執行';
 if(task==='營救'&&!s.heroes.some(h=>h.prison===town))return '此處沒有我方俘虜';
 if(task==='迷魂藥'&&f.sleep)return '對方仍在昏睡';
 if(['索討','竊盜'].includes(task)&&!f.stock[item])return '對方庫存不足';
 if(s.money<80)return '出使需金 80';
 s.money-=80;h.busy='出使';h.status=task+' · '+town;
 f.mission={...m,until:s.tick+RULES.dayTicks};
 return w.people[id].name+' 出使'+town+'，啟動時間後一日回報';
}
export function release(w:World,town:string){
 for(const h of w.state.heroes)if(h.prison===town){
  delete h.busy;delete h.prison;h.status='待命';
 }
}
export function capture(w:World,id:number,town:string){
 const h=w.state.heroes[id];
 h.prison=town;h.busy='被俘';h.status=town+' 被俘';
 w.note(w.people[id].name+' 被俘於'+town+'，可派盜賊營救');
}
function resolve(w:World,f:Fort,m:Mission){
 const s=w.state,c=s.campaign!,h=s.heroes[m.id],{town,task,item}=m;
 delete h.busy;h.status='待命';
 const ok=roll(roads(w),100)<odds(w,m);
 h.missions=(h.missions??0)+1;
 if(!ok){
  f.friends=Math.max(0,f.friends-10);
  if(trade(task)==='盜賊'&&task!=='營救'&&roll(roads(w),100)<25)capture(w,m.id,town);
  return '失敗';
 }
 switch(task){
 case '親善':f.friends=Math.min(100,f.friends+25);return '友好 '+f.friends;
 case '結盟':f.treaty=today(w)+90;return '締盟九個月';
 case '解盟':f.treaty=0;f.friends=0;return '解除盟約';
 case '挑釁':f.provoked=true;f.friends=0;return '守軍迎戰，下次交鋒敵軍先鋒出陣';
 case '索討':case '竊盜':{
  const n=Math.min(f.stock[item],item==='treasure'?1:item==='money'||item==='food'?150:20);
  f.stock[item]-=n;
  if(item==='treasure')c.treasures=(c.treasures??0)+n;
  else if(item==='money'||item==='food'||item==='weapons')s[item]=(s[item]??0)+n;else c[item]+=n;
  if(task==='竊盜')f.friends=0;
  return loot[item]+' +'+n;
 }
 case '迷魂藥':f.sleep=3;return '三日內停工、無法反擊';
 case '營救':release(w,town);return '救回被俘好漢';
 case '威壓':{
  const team=f.staff.splice(0);
  c.occupied.push(town);release(w,town);
  const cells=w.tiles.filter(t=>t.kind==='plain'&&w.walkable(t.x,t.y)&&!s.heroes.some(h=>h.x===t.x&&h.y===t.y))
   .sort((a,b)=>Math.hypot(a.x-30,a.y-28)-Math.hypot(b.x-30,b.y-28));
  team.forEach((n,i)=>enlist(w,n,cells[i].x,cells[i].y));
  return '歸附，'+team.length+' 人入寨';
 }
 }
}
export function advanceEnvoys(w:World){
 const s=w.state,c=s.campaign!;
 for(const [town,f] of Object.entries(c.forts??{})){
  if(c.occupied.includes(town))continue;
  if(s.tick%RULES.dayTicks===0){
   if(!f.sleep&&!f.mission&&today(w)%10===0)f.staff=locals(w,town).slice(-3);
   if(f.sleep)f.sleep--;
   else{f.stock.money+=10;f.stock.food+=20}
  }
  const m=f.mission;
  if(m&&m.until<=s.tick){
   delete f.mission;
   w.note(town+' · '+m.task+' · '+resolve(w,f,m));
  }
 }
}
