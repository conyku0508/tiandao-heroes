import {checkSociety} from './checkSociety';
import {convertSolo} from '../systems/units';
import {validPractice} from '../systems/training';
import {company,validateCampaign} from '../systems/campaign';
import {sites} from '../data/maps/basins';
import {fieldDuration} from '../systems/activity';
import {opening} from '../data/chapters';
import {initializeResidents,acceptsResidents,residentLimit,settled} from '../systems/residents';
import {World,type State} from '../systems/world';
import {RULES,definitions,SIZE} from '../data/rules';
const finite=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
export function validateSave(value:unknown):State {
 if(!value||typeof value!=='object')throw Error('存檔格式錯誤');const s=structuredClone(value) as State;
 const oldStats=s.ruleset==='prototype-3';
 const solo=oldStats||s.ruleset==='prototype-4';
 if(solo||s.ruleset==='prototype-5')s.ruleset=RULES.version;
 const legacy=s.ruleset==='prototype-1'||s.ruleset==='prototype-2';
 if(legacy&&s.version===1&&s.ruleset==='prototype-2')s.ruleset=RULES.version;
 if(s.version===1&&s.ruleset==='prototype-1'&&finite(s.tick)&&Number.isInteger(s.tick)){s.tick*=24;s.ruleset=RULES.version;}
 if(s.mapVersion===6){
  if(!s.choice||!Number.isInteger(s.choice.period)||!opening(s.choice))throw Error('劇本或首領存檔損毀');
 }else if(s.choice!==undefined)throw Error('舊地圖無法套用劇本');
 if(s.landscape!==undefined&&(!s.choice||(!sites.some(t=>t.title===s.landscape)&&s.landscape!==opening(s.choice)?.region)))throw Error('地形紀錄損毀');
 if(s.campaign!==undefined){
  if(!s.campaign||!Array.isArray(s.heroes))throw Error('軍務存檔損毀');
  if(solo&&s.campaign.battle)convertSolo(s);
  validateCampaign(s);
 }
 const people=company(s);
 if(s.mapVersion!==6&&s.mapVersion!==undefined&&s.mapVersion!==1&&s.mapVersion!==2&&s.mapVersion!==3&&s.mapVersion!==4&&s.mapVersion!==5)throw Error('不支援的地圖版本，原存檔已保留');
 if(s.version!==1||s.ruleset!==RULES.version)throw Error('存檔版本不相容，原存檔已保留');
 if(!['tick','seed','money','food','population','satisfaction','tax','nextId'].every(k=>finite(s[k as keyof State]))||!Number.isInteger(s.tick)||!Array.isArray(s.buildings)||!Array.isArray(s.heroes)||s.heroes.length!==people.length||!Array.isArray(s.log)||!s.log.every(x=>typeof x==='string'))throw Error('存檔資料不完整');
 // Older campaigns used 90 as the provisional maximum for every companion.
 if(s.mapVersion===6&&(oldStats||!s.landscape))for(const h of s.heroes){
  if(s.landscape&&!people[h?.id]?.provisional)continue;
  const cap=people[h?.id]?.health;
  if(cap<90&&finite(h.stamina)&&h.stamina>cap&&h.stamina<=90)h.stamina=cap;
 }
 const position=(p:{x:number;y:number})=>Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<SIZE&&p.y<SIZE;
 if(s.buildings.length>4096||new Set(s.buildings.map(b=>b.id)).size!==s.buildings.length||!s.buildings.every(b=>Number.isInteger(b.id)&&b.id>0&&b.id<s.nextId&&b.kind in definitions&&position(b)&&finite(b.progress)&&b.progress<=1&&finite(b.scale)&&[1,2,3].includes(b.level)))throw Error('建築存檔損毀');
 if(new Set(s.heroes.map(h=>h.id)).size!==people.length||!s.heroes.every((h,i)=>h.id===i&&validPractice(h.practice)&&people[h.id]&&position(h)&&finite(h.stamina)&&h.stamina<=people[h.id].health&&typeof h.status==='string'&&Array.isArray(h.path)&&h.path.every(i=>Number.isInteger(i)&&i>=0&&i<4096)&&(h.target===null||s.buildings.some(b=>b.id===h.target))))throw Error('人物存檔損毀');
 const cell=(i:number)=>Number.isInteger(i)&&i>=0&&i<SIZE*SIZE;
 if(s.cleared!==undefined&&(!Array.isArray(s.cleared)||!s.cleared.every(cell)||new Set(s.cleared).size!==s.cleared.length))throw Error('整地紀錄損毀');
 if([s.weapons,s.forgeTicks,s.fame].some(n=>n!==undefined&&(!Number.isSafeInteger(n)||n<0))||(s.forgeTicks??0)>=RULES.dayTicks)throw Error('鍛造紀錄損毀');
 const active=new Set<number>();
 for(const h of s.heroes){
  const r=h.recovery;
  if(r!==undefined&&(!r||!Number.isSafeInteger(r.until)||r.until<=s.tick||r.until>s.tick+5*RULES.dayTicks||!['醫館','醫生處','原地'].includes(r.place)||h.field||h.target!==null))throw Error('療傷紀錄損毀');
  const f=h.field;
  if(f?.animal!==undefined&&!['狼','熊','虎'].includes(f.animal))throw Error('猛獸資料損毀');
  if(f===undefined)continue;
  if(!f||!['hunt','clear'].includes(f.kind)||h.target!==null||!cell(f.tile)||active.has(f.tile)||
    (h.path.at(-1)??(h.y*SIZE+h.x))!==f.tile||!Number.isInteger(f.progress)||f.progress<0||f.progress>=fieldDuration[f.kind])throw Error('林地派工資料損毀');
  active.add(f.tile);
 }
 if(active.size){
  const world=new World(s);
  for(const i of active)if(world.tiles[i].kind!=='forest'||world.at(i%SIZE,Math.floor(i/SIZE)))throw Error('林地位置損毀');
 }
 if(!Number.isSafeInteger(s.population))throw Error('人口資料損毀');
 checkSociety(s);
 if(legacy)initializeResidents(s);
 if(s.buildings.some(b=>!Number.isInteger(b.residents)||b.residents<0||b.residents>(acceptsResidents(b)?residentLimit:0))||settled(s)>s.population)throw Error('住民資料損毀');
 return s;
}
function db():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open('tiandao-heroes',1);r.onupgradeneeded=()=>r.result.createObjectStore('saves');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('請關閉其他遊戲分頁後重試'));});}

// Copy the original and replace the manual slot within the same transaction.
// Reading alone never overwrites the manual slot.
async function access(slot:string,replacement?:State){
 const d=await db();
 try{
  return await new Promise<unknown>((resolve,reject)=>{
   const tx=d.transaction('saves','readwrite'),store=tx.objectStore('saves');
   const read=store.get(slot);
   read.onsuccess=()=>{
    const old=read.result;
    if(slot==='manual'&&old?.ruleset==='prototype-5')store.put(old,'before-roads');
    if(slot==='manual'&&old?.ruleset==='prototype-4')store.put(old,'before-units');
    if(slot==='manual'&&old?.ruleset==='prototype-3')store.put(old,'before-story-stats');
    if(slot==='manual'&&['prototype-1','prototype-2'].includes(old?.ruleset))store.put(old,'before-residents');
    if(replacement)store.put(replacement,'manual');
   };
   tx.oncomplete=()=>resolve(read.result);
   tx.onabort=()=>reject(Error('存檔操作失敗，未覆寫原進度'));
  });
 }finally{d.close();}
}
export async function saveWorld(world:World){await access('manual',validateSave(world.state));}
export async function loadWorld(backup:boolean|'stats'|'roads'=false){
 const result=await access(backup==='roads'?'before-roads':backup==='stats'?'before-story-stats':backup?'before-residents':'manual');
 if(!result)throw Error(backup?'此瀏覽器沒有舊制備份':'尚未儲存進度');
 return new World(validateSave(result));
}
