import {descriptions} from '../data/maps/basins';
import {geography,regions} from '../systems/duties';
import type {World,Building} from '../systems/world';
import {footprint} from '../systems/world';
import {residentLimit,settled,populationDay,dailyFood,professions} from '../systems/residents';
import {RULES,definitions,type BuildingKind} from '../data/rules';

export const terrainNames={plain:'平地',forest:'林地',rock:'岩壁',river:'水域',hill:'丘陵',road:'道路'};
export function bonusText(world:World,kind:BuildingKind,x:number,y:number){
 const {market,road,fertility}=world.siteBonus(kind,x,y);
 if(kind==='farmland')return '肥沃 '+fertility+'% · '+(market?'市場 +25%':'無市場加成');
 if(kind==='market'||kind==='tavern')return road?'臨路 +15%':'無臨路加成';
 return kind==='fishery'?'水岸漁場':'';
}
export function production(world:World,b:Building){
 const qty=world.yield(b);
 const grain=b.kind==='farmland'||b.kind==='fishery';
 const days=b.kind==='farmland'?RULES.harvestDays:RULES.seasonDays;
 const left=days-Math.floor(world.state.tick/RULES.dayTicks)%days;
 return {qty,grain,left};
}
export function buildingInfo(w:World,b:Building){
 const rows=['施工 '+Math.floor(b.progress*100)+'%　規模 '+b.scale.toFixed(2)+' / '+b.level*2];
 if(b.kind==='barracks')rows.push('庫存兵器 '+(w.state.weapons??0)+' 件　鍛造 '+Math.floor((w.state.forgeTicks??0)*100/RULES.dayTicks)+'%');
 if(professions[b.kind]){
  rows.push('住民 '+b.residents+' / '+residentLimit+'　適職 '+professions[b.kind]);
  rows.push(bonusText(w,b.kind,b.x,b.y));
  const p=production(w,b);
  rows.push(b.progress===1?p.left+' 日後結算　預估'+(p.grain?'糧食':'金錢')+' +'+p.qty:'完工後才能安置住民及生產');
 }
 return rows.filter(Boolean).join('<br>');
}

const pages=['人口','地形','發展','記事','簡介'];
export function report(panel:HTMLElement,world:World,onLocate:(b:Building)=>void){
 const s=world.state;
 const tabs=document.createElement('div'),body=document.createElement('div');
 tabs.className='report-tabs';body.className='report-body';
 panel.querySelector('p')?.remove();
 panel.append(tabs,body);
 const counts=new Map<string,number>();

 let page=0,previous='',part=0,region=world.site?.region??'山東';
 const nav=document.createElement('div');
 nav.className='report-pages';
 panel.append(nav);
 function slice<T>(items:T[],count:number){
  const pages=Math.ceil(items.length/count);
  part=Math.max(0,Math.min(part,pages-1));
  nav.hidden=pages<2;
  const html='<button aria-label="上一頁" '+(part?'':'disabled')+'>‹</button> '+(part+1)+' / '+pages+' <button aria-label="下一頁" '+(part+1<pages?'':'disabled')+'>›</button>';
  if(nav.dataset.content!==html){
   nav.dataset.content=html;nav.innerHTML=html;
   nav.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{part+=i?1:-1;render();});
  }
  return items.slice(part*count,part*count+count);
 }
 const row=(name:string,value:string|number)=>'<div class="row">'+name+'<strong>'+value+'</strong></div>';
 function render(){
  const top=body.scrollTop;
  body.dataset.sheet=String(page);
  if(page!==2&&page!==3)nav.hidden=true;
  const day=populationDay(s);
  const assigned=settled(s);
  const homes=s.buildings.filter(b=>professions[b.kind]&&b.progress===1);
  const used=s.buildings.filter(b=>footprint(b.kind)===2).length;
  let content='';
  if(page===0){
   content=row('全寨人口',s.population+' 人')+
    row('已安置 ／ 容量',assigned+' / '+world.capacity())+
    row('待安置',s.population-assigned)+
    row('明日人口 · '+day.cause,(day.delta>0?'+':'')+day.delta+' 人')+
    row('每日耗糧',dailyFood(s))+
    row('民心 ／ 稅率',s.satisfaction.toFixed(1)+' / '+s.tax+'%')+
    '<div class="orders"><button id="tax-down" data-tax="-5">減稅 5%</button><button id="tax-up" data-tax="5">加稅 5%</button></div>'+
    '<p>完工的耕地、漁場、市場、酒館各容納 1,000 人。超過 25% 稅率會降低民心。缺糧或住民無處安置時人口外流。</p>';
  }else if(page===1){
   counts.clear();
   for(const t of world.tiles)counts.set(t.kind,1+(counts.get(t.kind)||0));
   const colors=['#79994a','#345c3c','#888777','#368697','#aa9239','#bb9365'];
   content='<div class="terrain-legend">'+Object.entries(terrainNames).map(([k,label],i)=>{
    const count=counts.get(k)||0;
    const pct=100*count/world.tiles.length;
    return '<div>'+label+'<i><u style="width:'+pct+'%;background:'+colors[i]+'"></u></i><b>'+count+' 格</b></div>';
   }).join('')+'</div>'+row('全圖高度','0 – '+Math.max(...world.tiles.map(t=>t.z))+' 層')+
   '<p>統計目前地貌，含設施下方地塊。可建設須另查占地及高差。點空地可查肥沃度，耕地採四格平均。漁場須近水，岩壁不可通行。</p>'+
   '<div class="orders"><button data-site="farmland">找耕地</button><button data-site="fishery">找漁場</button></div>';
  }else if(page===2){
   const forecasts=homes.map(b=>production(world,b));
   const next=Math.min(...forecasts.map(p=>p.left));
   const totals=(grain:boolean)=>forecasts.filter(p=>p.left===next&&p.grain===grain).reduce((n,p)=>n+p.qty,0);
   content=row('主要設施',used+' / '+world.facilityLimit)+
    row('已派工 ／ 好漢',s.heroes.filter(h=>h.target!==null||h.field).length+' / '+s.heroes.length)+
    (homes.length?row(next+' 日後預估','糧 +'+totals(true)+'　金 +'+totals(false)):'')+
    '<div class="ledger-head">設施 · 點選定位<span>住民　派工　規模</span></div>'+
    slice(s.buildings.filter(b=>footprint(b.kind)===2),innerHeight<=500?2:5).map(b=>{
     const workers=s.heroes.filter(h=>h.target===b.id).length;
     return '<button class="ledger-row" data-id="'+b.id+'"><span>'+definitions[b.kind].name+' '+b.x+','+b.y+'</span><b>'+(professions[b.kind]?b.residents:'—')+'</b><b>'+workers+'</b><b>'+(b.progress<1?Math.floor(b.progress*100)+'%':b.scale.toFixed(2))+'</b></button>';
    }).join('')+'<p>在建顯示進度。收入以當前規模與稅率估算，實收依結算日狀態。</p>';
  }else if(page===4){
   const site=world.site!;
   const options=Object.keys(regions).map(r=>'<option '+(r===region?'selected':'')+'>'+r+'</option>').join('');
   const local=region===site.region;
   content='<select aria-label="地區簡介" id="region">'+options+'</select>'+
    row(local?world.title+' · 容量':'要塞數',local?world.facilityLimit:Object.keys(regions[region]).length)+
    '<p>'+(local&&s.landscape&&descriptions[world.title]||geography[region])+'</p>'+
    '<p>要塞與設施上限　'+Object.entries(regions[region]).map(([name,n])=>name+' '+n).join('　')+'</p>'+
    (local?row('首領',site.chief.name)+row('好漢 ／ 民望',s.heroes.length+' ／ '+(s.fame??0)):'');
  }else{
   // Logs originate in user-controlled save data.
   const list=document.createElement('ol');
   for(const line of slice(s.log,innerHeight<=500?4:10)){const li=document.createElement('li');li.textContent=line;list.append(li);}
   content=list.outerHTML;
  }
  if(previous!==content){previous=content;body.innerHTML=content;body.scrollTop=top;}
 }
 (world.site?pages:pages.slice(0,4)).forEach((name,i)=>{
  const btn=document.createElement('button');btn.textContent=name;
  btn.onclick=()=>{
   page=i;part=0;body.scrollTop=0;
   Array.from(tabs.children).forEach((el,j)=>el.classList.toggle('active',j===i));
   render();
  };
  tabs.append(btn);
 });
 tabs.firstElementChild!.classList.add('active');
 body.onchange=e=>{
  if(e.target instanceof HTMLSelectElement){region=e.target.value;render();}
 };
 body.onclick=e=>{
  const btn=(e.target as Element).closest('button');
  if(!btn)return;
  if(btn.dataset.tax){world.setTax(s.tax+Number(btn.dataset.tax));render();}
  const b=s.buildings.find(item=>item.id===Number(btn.dataset.id));
  if(b)onLocate(b);
  if(btn.dataset.site){
   document.querySelector<HTMLButtonElement>('[data-action=build]')!.click();
   panel.querySelector<HTMLButtonElement>('[data-kind='+btn.dataset.site+']')!.click();
  }
 };
 render();
 return render;
}
