import type {State} from './world';

export const kit={soldiers:'士兵',weapons:'武器',horses:'軍馬',ships:'軍船',scrolls:'道符'};
export type Supply=keyof typeof kit;
export const supplies=Object.keys(kit) as Supply[];
export type Loadout={id:number}&Record<Supply,number>;
export type Unit=Loadout&{range:number;reserve:number;moved?:boolean;acted:boolean;boosted:boolean};
export type Battle={
 target:string;raid:boolean;round:number;enemy:number;units:Unit[];confused:boolean;enemyEnergy:number;
};
export const available=(u:Unit)=>u.soldiers>0&&!u.acted;
export function deployed(s:State,id:number){
 return s.campaign?.battle?.units.some(u=>u.id===id)??false;
}
export function inventory(s:State,k:Supply){
 return k==='weapons'?s.weapons??0:s.campaign?.[k]??0;
}
export const maxParty=20;
export function quote(team:Loadout[]){
 const tier=Math.ceil(team.length/5),soldiers=team.reduce((n,u)=>n+u.soldiers,0);
 // 暫定：每五人一級，兵力按十人進位。
 const money=tier*50+Math.ceil(soldiers/10);
 return {tier,soldiers,money,food:2*money};
}
export const personal=({id,soldiers,weapons,horses,ships,scrolls}:Loadout):Loadout=>
 ({id,soldiers,weapons,horses,ships,scrolls});
export function pool(s:State,k:Supply,ids?:number[]){
 return inventory(s,k)+(s.campaign?.loadouts??[]).reduce((n,u)=>n+(!ids||ids.includes(u.id)?u[k]:0),0);
}
export function distribute(s:State,ids:number[],home=false):Loadout[]{
 return ids.map((id,i)=>{
  const share=(k:Supply)=>Math.min(1000,Math.floor((pool(s,k,home?undefined:ids)+ids.length-1-i)/ids.length));
  return {id,soldiers:share('soldiers'),weapons:share('weapons'),horses:share('horses'),ships:share('ships'),scrolls:share('scrolls')};
 });
}
export function transfer(s:State,team:Loadout[],direction:1|-1){
 for(const k of supplies){
  const total=team.reduce((n,u)=>n+u[k],0);
  if(!total)continue;
  if(k==='weapons')s.weapons=(s.weapons??0)+total*direction;
  else s.campaign![k]+=total*direction;
 }
}
export function issue(s:State,team:Loadout[],home:boolean){
 const c=s.campaign!,old=c.loadouts??[];
 const replace=(u:Loadout)=>home||team.some(t=>t.id===u.id);
 transfer(s,old.filter(replace),1);
 transfer(s,team,-1);
 c.loadouts=home?team.map(personal):old.filter(u=>!replace(u));
}
export function validHome(s:State,team:Loadout[]){
 return Array.isArray(team)&&team.every(u=>u&&Number.isInteger(u.id)&&s.heroes[u.id]&&validKit(u)&&!deployed(s,u.id))&&
  new Set(team.map(t=>t.id)).size===team.length;
}
export function shortage(s:State,team:Loadout[],home=false){
 const ids=home?undefined:team.map(u=>u.id);
 const k=supplies.find(k=>team.reduce((n,u)=>n+u[k],0)>pool(s,k,ids));
 return k?kit[k]+'不足':'';
}
export function checkTeam(s:State,team:Loadout[]){
 if(team.length>maxParty)return '出征最多 20 人';
 if(!team.length||new Set(team.map(t=>t.id)).size!==team.length)return '請選不同的好漢';
 for(const u of team){
  const h=s.heroes[u.id];
  if(!Number.isInteger(u.id)||!h||h.busy||h.recovery||h.field||h.path.length||h.target!==null||h.stamina<10)
   return '請選待命且體力至少 10 的好漢';
  if(!validKit(u)||!u.soldiers)return '每隊至少一兵，各項上限一千';
 }
 if(team.reduce((n,u)=>n+u.soldiers,0)<20)return '出征至少需 20 兵';
 return shortage(s,team);
}
const validKit=(u:Loadout)=>supplies.every(k=>Number.isInteger(u[k])&&u[k]>=0&&u[k]<=1000);
export function validUnits(s:State,b:Battle){
 return b.units?.length<=maxParty&&Array.isArray(b.units)&&b.units.length>0&&b.units.length<=s.heroes.length&&
  typeof b.confused==='boolean'&&Number.isInteger(b.enemyEnergy)&&b.enemyEnergy>=0&&b.enemyEnergy<=100&&
  b.units.every(u=>u&&validKit(u)&&Number.isInteger(u.id)&&s.heroes[u.id]?.target===null&&
   !s.heroes[u.id].busy&&!s.heroes[u.id].field&&!s.heroes[u.id].path?.length&&!s.heroes[u.id].recovery&&
   Number.isInteger(u.reserve)&&u.reserve>=0&&u.reserve+u.soldiers<=1000&&
   Number.isInteger(u.range)&&u.range>=1&&u.range<=6&&(u.moved===undefined||typeof u.moved==='boolean')&&typeof u.acted==='boolean'&&typeof u.boosted==='boolean')&&
  b.units.some(available)&&new Set(b.units.map(u=>u.id)).size===b.units.length;
}

// Convert the sole active commander in a v14 battle. Preserve any excess
// treasury at home, including stock beyond one unit's carrying capacity.
export function convertSolo(s:State){
 const c=s.campaign!;
 const old=c.battle as unknown as Omit<Battle,'units'|'confused'|'enemyEnergy'>&{
  id:number;range:number;energy:number;reserve:number
 };
 const h=s.heroes[old.id];
 if(!h||!Number.isInteger(old.id)||!Number.isInteger(old.energy)||old.energy<0||old.energy>100||
  !Number.isSafeInteger(old.reserve)||old.reserve<0)throw Error('舊軍務存檔損毀');
 const [load]=distribute(s,[old.id]);
 const reserve=Math.min(old.reserve,1000-load.soldiers);
 if(old.reserve>reserve)c.soldiers+=old.reserve-reserve;
 transfer(s,[load],-1);
 h.stamina=old.energy;
 c.battle={target:old.target,raid:old.raid,round:old.round,enemy:old.enemy,
  confused:false,enemyEnergy:100,units:[{...load,range:old.range,reserve,acted:false,boosted:false}]};
}
