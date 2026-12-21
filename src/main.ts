import {council} from "./view/Council";
import {sites} from './data/maps/basins';
import {recommended,suitability} from './systems/duties';
import {identity} from './data/people';
import {density} from './view/FortressScene';
import {chapterMenu} from './view/ChapterMenu';
import {terrainNames,report,buildingInfo,bonusText} from './view/Report';
import {project} from './view/FortressScene';
import {addCommandIcons} from './view/CommandIcons';
import Phaser from 'phaser';
import {drawHeroPortraits} from './view/HeroPortrait';
import {Minimap} from './view/Minimap';
import {FortressScene} from './view/FortressScene';
import {World} from './systems/world';
import {definitions,RULES,type BuildingKind} from './data/rules';
import {saveWorld,loadWorld} from './services/save';
import {Officers,profile} from './view/Officers';
import './style.css';
import './commands.css';
import './marsh.css';
import './landscape.css';
import {Soundscape} from './services/sound';
import {sounds,weather,type Sound} from './systems/activity';
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const locationMenu=document.createElement('select');
locationMenu.id='location-menu';locationMenu.setAttribute('aria-label','試玩要塞');
locationMenu.append(new Option('劇本原址',''),...sites.map(t=>new Option(t.region+' · '+t.title,t.title)));
$('continue').before(locationMenu);
const choice=chapterMenu($('welcome'),{period:1,leader:'晁蓋'},locationMenu);
const debugParams=new URLSearchParams(location.search);
const legacy=import.meta.env.DEV&&(debugParams.has('legacy4')||debugParams.has('legacy5'));
let world=legacy?new World(undefined,debugParams.has('legacy4')?4:5):new World(undefined,5,{...choice}),selectedBuilding:number|null=null,selectedHero:number|null=null,mode='',buildKind:BuildingKind|null=null,selectedWorkers=new Set<number>(),assigning=false,started=false,busy=false;
addCommandIcons();
const audio=new Soundscape();
let field:'hunt'|'clear'|null=null;
const scene=new FortressScene('fortress');scene.world=world;
$<HTMLButtonElement>('start').disabled=true;$<HTMLButtonElement>('continue').disabled=true;let officers:Officers;
function startupStatus(message:string){
 if($('welcome').hidden)toast(message);
 else $('startup').textContent=message;
}
scene.onStatus=startupStatus;
scene.onFailure=error=>{
 console.error(error);
 $('startup').textContent='啟動失敗，請重新載入。';
 $('retry').hidden=false;
};
scene.ready=()=>{
 officers=new Officers(scene,id=>{
  close();selectedHero=id;
  scene.focusOfficer(id);
  openHero();
 });
 officers.update(world);
 $('opening').dataset.initialized='true';
 $('retry').hidden=true;
 startupStatus('');
 $<HTMLButtonElement>('start').disabled=false;$<HTMLButtonElement>('continue').disabled=false;};
// Avoid lower-edge WebGL clipping observed on short landscape viewports.
const compactScreen=Math.min(window.innerWidth,window.innerHeight)<=500;
const game=new Phaser.Game({type:compactScreen||(import.meta.env.DEV&&new URLSearchParams(location.search).has('canvas'))?Phaser.CANVAS:Phaser.AUTO,parent:'game',fps:{target:30,forceSetTimeOut:true},pixelArt:false,antialias:true,scale:{mode:Phaser.Scale.NONE,zoom:1/density,width:Math.round(innerWidth*density),height:Math.round(innerHeight*density)},scene:[scene],input:{activePointers:3}});
window.addEventListener('resize',()=>game.scale.resize(Math.round(innerWidth*density),Math.round(innerHeight*density)));
const minimap=new Minimap($<HTMLCanvasElement>('minimap'),scene);
$('minimap-toggle').onclick=()=>{$('minimap-window').classList.toggle('collapsed');};
const panel=$('panel');let toastTimer=0;
function toast(message:string){$('notice').textContent=message;$('notice').classList.add('visible');window.clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>$('notice').classList.remove('visible'),4000);}
scene.onBeat=job=>audio.beat(job);
document.addEventListener('click',e=>{
 const button=(e.target as Element).closest('button');
 if(!button)return;
 if(started||button.id==='start'||button.id==='continue'){
  try{audio.unlock();}catch{/* Audio may be unavailable in a restricted browser. */}
 }
 if(started&&!button.dataset.sound)audio.beat('ui');
},true);
function setSpeed(n:number){if(n&&world.state.campaign?.battle){toast('請從指令完成遠征');return}scene.speed=n;audio.setScene(n>0,weather(world));document.querySelectorAll<HTMLButtonElement>('#speeds button').forEach(b=>b.classList.toggle('active',Number(b.dataset.speed)===n));}
$('speeds').innerHTML=[0,1,2,4].map(n=>`<button data-speed="${n}" aria-label="${n?`${n}倍速`:'暫停'}">${n?n+'×':'暫停'}</button>`).join('');
$('speeds').onclick=e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-speed]');if(b&&started)setSpeed(Number(b.dataset.speed));};
const cancel=$('cancel-order');
function clearOrder(){
 panel.classList.remove('placing');
 field=null;scene.showForest=false;assigning=false;selectedWorkers.clear();cancel.hidden=true;buildKind=null;scene.preview=null;
}
function selectTarget(ids:number[]){
 close();
 $('notice').classList.remove('visible');
 selectedWorkers=new Set(ids);assigning=true;
 cancel.hidden=false;
 cancel.textContent='請點選工作設施　·　取消 ×';
}
cancel.onclick=()=>{close();};
$('grid').onclick=()=>{scene.grid=!scene.grid;if(scene.grid&&scene.zoom<=.58)scene.zoomAt(.75);$('grid').setAttribute('aria-pressed',String(scene.grid));};
$('fold').onclick=()=>{
 const folded=$('officer').classList.toggle('folded');
 $('fold').textContent=folded?'＋':'−';
};
$('dispatch').onclick=()=>selectTarget([officers.id]);
$('locate').onclick=()=>scene.focusOfficer(officers.id);
$('rest').onclick=()=>{world.rest(officers.id);officers.update(world);};
$('zoom-level').onclick=()=>{
 const zoom=scene.zoom;
 scene.zoomAt([.35,.5,.75,1,1.5].find(n=>n>zoom+.01)??.35);
};
function close(){scene.chosen=null;clearOrder();panel.hidden=true;mode='';}
function heading(title:string,subtitle:string){panel.dataset.page=mode;panel.hidden=false;panel.classList.remove('placing');panel.scrollTop=0;panel.innerHTML=`<button class="close" aria-label="關閉面板">×</button><h2>${title}</h2><p>${subtitle}</p>`;panel.querySelector('.close')!.addEventListener('click',close);}
function openBuild(){mode='build';assigning=false;heading(buildKind?definitions[buildKind].name:selectedWorkers.size?'由'+world.people[officers.id].name+'營建':'營建山寨','綠格可選，金框可建，紅框請另選位置。');panel.insertAdjacentHTML('beforeend',`<div id="placement"></div><div class="grid">${(Object.keys(definitions) as BuildingKind[]).filter(k=>!['headquarters','housing'].includes(k)).map(k=>`<button class="card ${buildKind===k?'active':''}" data-kind="${k}">${definitions[k].name}<small>金 ${definitions[k].cost} · 約 ${definitions[k].days} 日</small></button>`).join('')}</div><p class="muted">住民分配至完工的生產設施。施工速度依人數與能力變動。</p>`);
 panel.querySelectorAll<HTMLButtonElement>('[data-kind]').forEach(b=>b.onclick=()=>{buildKind=b.dataset.kind as BuildingKind;scene.preview=buildKind;openBuild();panel.classList.add('placing');});renderPlacement();}
function renderPlacement(){const el=$('placement');if(!el||!buildKind)return;const p=scene.selected;if(!p){el.innerHTML='<p>'+definitions[buildKind].name+'　·　點選綠格預覽</p>';return;}const error=world.canBuild(buildKind,p.x,p.y);el.innerHTML=`<h3>${definitions[buildKind].name} · ${p.x}, ${p.y}</h3><p>${error||(bonusText(world,buildKind,p.x,p.y)||'可建造')+' · 金 '+definitions[buildKind].cost}</p><button id="confirm-build" class="primary wide" ${error?'disabled':''}>確認建造</button>`;$('confirm-build').onclick=()=>{const err=world.build(buildKind!,p.x,p.y);if(err){renderPlacement();return;}selectedBuilding=world.state.nextId-1;
 const msg=selectedWorkers.size?(world.assign([...selectedWorkers],selectedBuilding)??'已派遣好漢，開始計時後動工'):'建造規劃完成，請指派好漢';
 scene.refreshBuildings();clearOrder();openBuilding();toast(msg);};}
function openHeroes(page=0){mode='heroes';buildKind=null;scene.preview=null;heading(assigning?'選擇施工／工作好漢':'山寨好漢',assigning?'可選多位，再確認派往此設施。':'選取查看資料；勾選多位後可在地圖上指定建築。');
 const count=innerHeight<500?4:innerHeight<618?6:innerHeight<760?8:12;
 const target=assigning?world.state.buildings.find(b=>b.id===selectedBuilding):undefined;
 const list=target?recommended(world,target):world.state.heroes;
 const pages=Math.ceil(list.length/count);
 if(target)panel.querySelector('h2')!.textContent=definitions[target.kind].name+' · 推薦優先';
 const info=(h:typeof list[number])=>{
  const who=world.people[h.id],role=who.profession+(who.rank??'');
  if(!target||h.recovery)return role+' · '+h.status;
  const {fit,label,value}=suitability(world,h,target);
  return (fit?'★ ':'')+role+' '+label+value+(h.target!==null||h.field?' · 忙':'');
 };
 panel.insertAdjacentHTML('beforeend','<div class="worklist">'+list.slice(page*count,(page+1)*count).map(h=>`<div class="row"><canvas width="72" height="72" data-portrait="${h.id}" aria-label="${world.people[h.id].name}"></canvas><label><button data-hero="${h.id}" style="border:0;background:none;padding:0;min-height:24px">${world.people[h.id].name}</button><br><small>${info(h)}</small></label><input type="checkbox" aria-label="選取${world.people[h.id].name}" data-worker="${h.id}" ${h.recovery?"disabled":""} ${selectedWorkers.has(h.id)?'checked':''}></div>`).join('')+`</div><div class="paging"><button id="prev" aria-label="上一頁" ${page?'':'disabled'}>‹</button><span>${page+1} / ${pages}</span><button id="next" aria-label="下一頁" ${page+1<pages?'':'disabled'}>›</button><button id="assign-workers" class="primary wide">${assigning?'確認派工':'選擇目標建築'}</button></div>`);
 $('prev').onclick=()=>openHeroes(page-1);$('next').onclick=()=>openHeroes(page+1);
 drawHeroPortraits(panel,scene);
 panel.querySelectorAll<HTMLInputElement>('[data-worker]').forEach(b=>b.onchange=()=>{b.checked?selectedWorkers.add(Number(b.dataset.worker)):selectedWorkers.delete(Number(b.dataset.worker));});panel.querySelectorAll<HTMLButtonElement>('[data-hero]').forEach(b=>b.onclick=()=>{selectedHero=Number(b.dataset.hero);scene.focusOfficer(selectedHero);openHero();});
 $('assign-workers').onclick=()=>{if(!selectedWorkers.size){toast('請至少選取一位好漢');return;}if(assigning&&selectedBuilding!==null){const err=world.assign([...selectedWorkers],selectedBuilding);toast(err??'好漢已出發');assigning=false;openBuilding();}else{selectTarget([...selectedWorkers]);}};}
function openHero(){
 const h=world.state.heroes.find(h=>h.id===selectedHero);
 if(!h)return;
 clearOrder();mode='hero';officers.id=h.id;
 const d=world.people[h.id];scene.chosen=h.id;
 heading(d.name,d.profession);
 panel.querySelector('p')!.remove();
 panel.querySelector('h2')!.textContent=(d.alias||'好漢')+' · '+d.name;panel.insertAdjacentHTML('beforeend',profile(h,world)+
  '<div class="orders"><button id="hero-assign" class="primary">派工</button><button id="hero-build">營建</button><button id="hero-clear">整地</button><button id="hero-hunt">狩獵</button><button id="hero-rest">休息</button></div>');
 const info=identity(d.name);
 const bio=document.createElement('button');bio.id='bio';bio.textContent='列傳';
 const story=document.createElement('div');story.id='story';story.hidden=true;
 story.textContent=info.bio;
 const note=document.createElement('small');
 note.textContent=(info.serial>0&&info.serial<=108?'梁山第'+info.serial+'席 · ':'')+(d.reference??(d.provisional?'能力暫定':'青衫攻略'));
 story.append(note);
 panel.append(bio);panel.querySelector('.profile')!.after(story);
 bio.onclick=()=>{story.hidden=!story.hidden;bio.textContent=story.hidden?'列傳':'能力';};
 drawHeroPortraits(panel,scene);
 officers.update(world);
 for(const kind of ['hunt','clear'] as const){
  $('hero-'+kind).onclick=()=>{
   close();scene.chosen=h.id;field=kind;scene.showForest=true;cancel.hidden=false;
   cancel.textContent=kind==='hunt'?'選林地 · 黃狼／紫熊／橙虎　取消 ×':'整地 · 點選林地　取消 ×';
  };
 }
 if(h.recovery)panel.querySelectorAll<HTMLButtonElement>('.orders button').forEach(b=>b.disabled=true);
 $('hero-assign').onclick=()=>{selectTarget([h.id]);scene.chosen=h.id;};
 $('hero-rest').onclick=()=>{world.rest(h.id);officers.update(world);};
 $('hero-build').onclick=()=>{
  selectedWorkers=new Set([h.id]);scene.selected=null;openBuild();
 };
}
function openBuilding(){clearOrder();mode='building';const b=world.state.buildings.find(b=>b.id===selectedBuilding);if(!b){close();return;}const d=definitions[b.kind];heading(d.name,d.description);const picture=document.createElement('canvas');picture.className='building-preview';picture.width=280;picture.height=110;const pc=picture.getContext('2d')!;pc.imageSmoothingEnabled=false;pc.fillStyle='#88986d';pc.fillRect(0,0,280,110);const source=scene.textures.get(scene.placementKey(b.kind,b.x,b.y)).getSourceImage() as HTMLCanvasElement;const ratio=Math.min(108/source.width,108/source.height);pc.drawImage(source,(280-source.width*ratio)/2,110-source.height*ratio,source.width*ratio,source.height*ratio);panel.append(picture);const workers=world.state.heroes.filter(h=>h.target===b.id);
 panel.insertAdjacentHTML('beforeend',`<span class="tag">Lv${b.level} · ${b.x}, ${b.y}</span><div class="progress"><i style="width:${b.progress*100}%"></i></div><div id="building-live"></div><p class="workers">派工：${workers.length>4?workers.length+' 人':workers.map(h=>world.people[h.id].name).join('、')||'尚未指派'}</p><div class="orders"><button id="building-assign" class="primary wide">指派好漢</button>${b.kind!=='headquarters'?'<button id="demolish" class="danger wide">拆除建築…</button>':''}</div><p class="muted">目前規模上限 ${b.level*2}，升級功能保留後續。金錢不會由拆除返還。</p>`);
 $('building-live').innerHTML=buildingInfo(world,b);
 $('building-assign').onclick=()=>{assigning=true;selectedWorkers=new Set(workers.map(h=>h.id));openHeroes();};if($('demolish'))$('demolish').onclick=()=>{const button=$('demolish');button.textContent='確認拆除？';button.onclick=()=>{toast(world.demolish(b.id)??'已拆除建築');scene.refreshBuildings();close();};};}
let refreshReport=()=>{};
function overview(){
 mode='overview';heading(world.title+' · 寨務','');
 refreshReport=report(panel,world,b=>{
  const p=project(b.x,b.y,world.tile(b.x,b.y).z);
  const c=scene.cameras.main;
  c.centerOn(p.x+Math.min(150*density,c.width*.21)/c.zoom,p.y);
  selectedBuilding=b.id;scene.selected={x:b.x,y:b.y};openBuilding();
 });
}
function soundPanel(tab=0){
 mode='sound';heading('聲音 · 水泊晨曲','');
 const groups:Sound[][]=[
  ['music','ui','walk','boat','rain','wind'],
  ['build','clear','farm','fish','trade','drink'],
  ['forge','train','hunt','fight','write']
 ];
 panel.querySelector('p')!.remove();
 panel.insertAdjacentHTML('beforeend','<div class="sound-tabs">'+['配樂與環境','營生','軍務與狩獵'].map((label,i)=>
  '<button data-tab="'+i+'" class="'+(i===tab?'primary':'')+'">'+label+'</button>').join('')+'</div><div class="sound-grid">'+
  groups[tab].map(key=>'<button data-sound="'+key+'">'+sounds[key]+' <b></b></button>').join('')+'</div>');
 panel.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(b=>b.onclick=()=>soundPanel(Number(b.dataset.tab)));
 panel.querySelectorAll<HTMLButtonElement>('[data-sound]').forEach(b=>{
  const key=b.dataset.sound as Sound;
  const refresh=()=>{
   b.setAttribute('aria-pressed',String(audio.enabled(key)));
   b.querySelector('b')!.textContent=audio.enabled(key)?'開':'關';
  };
  refresh();b.onclick=()=>{audio.toggle(key);refresh();};
 });
}
function help(tab=0){
 mode='help';heading('開寨指引 · 數值暫定','');
 const topics=[
  ['操作','拖曳移動地圖，雙指或滾輪縮放。點地圖人物或下方頭像查看資料。','選 1×、2×、4× 推進時間，每日分別為 24、12、6 秒。暫停仍可下令。切到背景自動暫停。','存檔只保留在本機瀏覽器。重新開啟後選「讀取存檔」。'],
  ['派工','選好漢 → 營建 → 耕地 → 點綠格 → 確認建造。點建築可再派多人。','好漢 → 整地或狩獵 → 點亮起的林地。整地可清林，獵勝得糧與民望，敗休五日。醫生或醫館縮至兩日，兼具只需一日。','軍營派人鍛造兵器。耕地每 60 日、漁場與商業每 30 日結算。'],
  ['山寨','新局每月 10 日，十二月至二月為雪景。僅模擬單寨，流浪簡化為自行立寨。能力優先採攻略資料，缺值以「—」或暫定標註。','聲音可逐項切換，打開時試聽。暫停只保留音樂和操作聲。','指令提供錄用、交易、擴建與遠征試玩。戰術與費用暫定，詳見手冊。']
 ];
 panel.querySelector('p')!.remove();
 panel.insertAdjacentHTML('beforeend','<div class="sound-tabs">'+topics.map(([title],i)=>
  '<button class="'+(tab===i?'primary':'')+'">'+title+'</button>').join('')+'</div>'+
  topics[tab].slice(1).map(text=>'<p>'+text+'</p>').join(''));
 panel.querySelectorAll<HTMLButtonElement>('.sound-tabs button').forEach((b,i)=>b.onclick=()=>help(i));
}
scene.onScenery=name=>{mode='scenery';heading(name,'山寨場景設施');panel.insertAdjacentHTML('beforeend','<p>寨牆會阻擋通行，寨門保留出入口。景觀倉儲院落占用土地；本版不提供產出、升級或拆除，避免將美術景觀誤作已實作的生產設施。</p>');};
scene.onSelect=(x,y,hero)=>{
 if(!field&&!buildKind&&!assigning&&world.state.campaign?.roads?.visitors.some(v=>v.x===x&&v.y===y)){
  close();setSpeed(0);council(world,scene,()=>help(),()=>saveWorld(world));return;
 }
 if(field&&selectedHero!==null){
  const err=world.fieldOrder(selectedHero,field,x,y);
  if(err){toast(err);return;}
  const order=sounds[field];close();
  toast(world.people[selectedHero].name+'已接令'+order+(scene.speed?'':'，請選倍速開始'));return;
 }
 if(buildKind){renderPlacement();panel.scrollTop=0;return;}scene.chosen=null;const b=world.at(x,y);if(assigning&&selectedWorkers.size&&!b){toast('請選擇設施，或取消派工');return;}if(assigning&&selectedWorkers.size&&b){toast(world.assign([...selectedWorkers],b.id)??'好漢已出發');selectedBuilding=b.id;assigning=false;openBuilding();return;}if(hero!==null){selectedHero=hero;scene.focusOfficer(hero);openHero();}else if(b){selectedBuilding=b.id;openBuilding();}else{mode='tile';
 const t=world.tile(x,y);
 const terrain=terrainNames[t.kind];
 const choices=(Object.keys(definitions) as BuildingKind[]).filter(k=>!['headquarters','housing'].includes(k)&&!world.canBuild(k,x,y));
 heading(terrain+' · '+x+'，'+y,'高度 '+t.z+' 層　'+(world.fertility(x,y)?'肥沃度 '+world.fertility(x,y)+'%　':'')+(world.walkable(x,y)?(t.kind==='river'?'乘船通行':'可步行'):'無法通行'));
 panel.insertAdjacentHTML('beforeend','<p>'+(choices.length?'可建設　'+choices.map(k=>definitions[k].name).join('、'):world.canBuild('farmland',x,y))+'</p><button id="tile-build" class="primary wide">在此營建</button>');
 $('tile-build').onclick=()=>{clearOrder();openBuild();};
}};
function enter(){
 $('site-name').textContent=world.title;
 document.body.classList.toggle('classic',!!world.state.choice);
 scene.grid=!!world.state.choice;
 $('grid').setAttribute('aria-pressed',String(scene.grid));
 officers.update(world);
 started=true;$('welcome').hidden=true;setSpeed(0);}
async function load(backup:boolean|'stats'|'roads'=false){
 if(busy)return;
 busy=true;
 setSpeed(0);
 const start=$<HTMLButtonElement>('start'),resume=$<HTMLButtonElement>('continue');
 start.disabled=resume.disabled=true;
 startupStatus('讀取存檔…');
 try{
  const next=await loadWorld(backup);
  if(next.state.mapVersion!==6){
   startupStatus('準備舊地圖…');
   await scene.prepareLegacy();
  }
  // Retain the current world if reading the file or its artwork fails.
  world=next;scene.world=world;scene.refreshTerrain();scene.refreshBuildings();scene.center();
  close();enter();toast((world.state.mapVersion??1)>=5?'進度已載入，時間暫停':'進度已載入，保留原有地圖與名單。');
 }catch(e){startupStatus((e as Error).message);}
 finally{start.disabled=resume.disabled=false;busy=false;}
}
$('start').onclick=()=>{
 if(!legacy&&(locationMenu.value||world.state.choice?.period!==choice.period||world.state.choice?.leader!==choice.leader)){
  world=new World(undefined,5,{...choice},locationMenu.value);if(!debugParams.has("test"))world.state.seed=crypto.getRandomValues(new Uint32Array(1))[0];scene.world=world;
  scene.refreshTerrain();scene.refreshBuildings();scene.center();
 }
 enter();
};$('continue').onclick=()=>load();
$('toolbar').onclick=async e=>{const action=(e.target as HTMLElement).closest<HTMLElement>('[data-action]')?.dataset.action;if(!action)return;close();if(action==='build'){scene.selected=null;openBuild();}if(action==='sound')soundPanel();if(action==='heroes'){assigning=false;openHeroes();}if(action==='overview')overview();if(action==='help'){setSpeed(0);if(world.state.choice)council(world,scene,()=>help(),()=>saveWorld(world));else help();}if(action==='save'&&!busy){busy=true;try{await saveWorld(world);toast('已儲存至此瀏覽器（IndexedDB）');}catch{toast('儲存失敗，請確認瀏覽器儲存權限');}finally{busy=false;}}if(action==='load'){mode='load';heading('讀取進度','讀檔會取代目前尚未儲存的進度。');panel.insertAdjacentHTML('beforeend','<button id="confirm-load" class="primary wide">確認讀取</button>');$('confirm-load').onclick=()=>load();
 panel.insertAdjacentHTML('beforeend','<button id="roads-backup" class="wide">讀取 v16 備份</button><button id="ratings-backup" class="wide">讀取 v14 備份</button><button id="backup" class="wide">從舊制備份重新轉換</button><p>首次讀取或覆蓋舊檔前，自動備份原始進度。重新轉換只替換畫面中的進度，按存檔才寫入。</p>');
 $('roads-backup').onclick=()=>load('roads');$('ratings-backup').onclick=()=>load('stats');$('backup').onclick=()=>load(true);}};
$('collapse').onclick=()=>document.querySelector('footer')!.classList.toggle('collapsed');$('zoom-in').onclick=()=>scene.zoomAt(scene.zoom*1.2);$('zoom-out').onclick=()=>scene.zoomAt(scene.zoom/1.2);$('center').onclick=()=>scene.center();
document.addEventListener('visibilitychange',()=>{if(document.hidden)setSpeed(0);});
let lastVisual='';setInterval(()=>{if(scene.marker&&officers){
 officers.update(world);
 if(mode==='hero'&&selectedHero!==null)panel.querySelectorAll<HTMLButtonElement>('.orders button').forEach(b=>b.disabled=!!world.state.heroes[selectedHero!].recovery);
 $('zoom-level').textContent=Math.round(scene.zoom*100)+'%';
 }
 const s=world.state,day=Math.floor(s.tick/RULES.dayTicks);$('resources').innerHTML=`<label>金錢<strong>${s.money.toLocaleString()}</strong></label><label>糧食<strong>${s.food.toLocaleString()}</strong></label><label>人口<strong>${s.population.toLocaleString()}</strong></label><label>民心<strong>${Math.floor(s.satisfaction)}</strong></label>`;const current=world.date;
 $('date').textContent=current?current.year+'年'+current.month+'月'+current.day+'日 · '+world.people[0].name:`第 ${Math.floor(day/RULES.seasonDays)+1} 季　開寨 ${day+1} 日`;const sky=weather(world);
 $('date').textContent+=' · '+sky+' · 民望 '+(s.fame??0);
 audio.setScene(scene.speed>0,sky);
 const events=$('events');events.replaceChildren();for(const [i,text] of s.log.slice(0,4).entries()){const row=document.createElement('p');if(i===0)row.id='event';const date=document.createElement('span');date.className='event-date';date.textContent=i===0?'最新':'先前';row.append(date,document.createTextNode(text));events.append(row);}if(scene.marker)minimap.draw();const signature=s.buildings.map(b=>`${b.id}:${b.progress===1}`).join(',');if(signature!==lastVisual&&scene.marker){scene.refreshBuildings();lastVisual=signature;}else if(scene.marker)scene.updateProgress();if(mode==='build'&&buildKind&&scene.selected){
 const {x,y}=scene.selected;
 const error=world.canBuild(buildKind,x,y);
 const btn=$<HTMLButtonElement>('confirm-build');
 if(btn&&btn.disabled!==!!error)renderPlacement();
 }
 if(mode==='overview'&&!panel.hidden)refreshReport();
 if(mode==='building'&&!panel.hidden){
  const b=world.state.buildings.find(b=>b.id===selectedBuilding);
  if(b&&$('building-live')){
   $('building-live').innerHTML=buildingInfo(world,b);
   const bar=panel.querySelector<HTMLElement>('.progress i');if(bar)bar.style.width=b.progress*100+'%';}}},500);
setSpeed(0);
// Explicitly opt-in test harness; never enabled in production builds.
if(import.meta.env.DEV&&new URLSearchParams(location.search).has('test'))Object.assign(window,{__game:{get world(){return world;},scene,game,audio,enter,save:()=>saveWorld(world),load}});
