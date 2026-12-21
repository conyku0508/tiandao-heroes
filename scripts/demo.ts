import {World} from '../src/systems/world';
import {fresh,order} from '../src/systems/campaign';
import {distribute,type Loadout} from '../src/systems/units';
import {prepare,field} from '../src/view/Army';
const root=document.querySelector('section')!,log=document.querySelector('.c-log')!;
const launch=document.querySelector<HTMLButtonElement>('#launch')!;
const mode=document.createElement('select');
mode.setAttribute('aria-label','移動規則');
mode.add(new Option('移動後仍可攻擊','yes'));
mode.add(new Option('移動即結束行動','no'));
const pics=new Map<string,HTMLImageElement>();
const scene={textures:{exists:(k:string)=>pics.has(k),get:(k:string)=>({getSourceImage:()=>pics.get(k)})}} as unknown as Phaser.Scene;
function reset(){
 const w=new World(undefined,5,{leader:'晁蓋',period:1}),s=w.state;
 s.campaign={...fresh(),soldiers:360,horses:120,ships:240,scrolls:300};s.weapons=180;
 let team=distribute(s,[0,1,4]);
 function render(message:string){
  log.textContent=message;root.replaceChildren();
  const b=s.campaign?.battle;
  if(b)field(w,scene,root,b,render);
  else{
   root.textContent=message+'。點「重配」再試一次。';
   launch.hidden=true;
  }
 }
 function edit(){
  launch.hidden=true;root.replaceChildren();
  log.textContent='試作 · 增減隊伍後可均分或手填，按完成查看編制。';
  prepare(w,root,team,result=>{
   team=result;root.replaceChildren();launch.hidden=false;
   root.append(mode);
   const change=document.createElement('button');change.textContent='修改編制';change.onclick=edit;root.append(change);
   const summary=document.createElement('select');summary.setAttribute('aria-label','各隊軍備');
   for(const t of team){
    const p=document.createElement('option');
    p.textContent=w.people[t.id].name+'　兵 '+t.soldiers+'　武 '+t.weapons+'　馬 '+t.horses+'　船 '+t.ships+'　符 '+t.scrolls;summary.append(p);
   }
   root.append(summary);
   log.textContent='選擇移動規則，再按出陣。演練不影響存檔。';
  });
 }
 launch.onclick=()=>{
  const msg=order(w,{type:'march',target:'燕京',followUp:mode.value==='yes',id:team[0].id,team,raid:false});
  if(s.campaign.battle){launch.hidden=true;render(msg)}else log.textContent=msg;
 };
 edit();
}
Promise.all(Object.entries((window as any).art).map(async ([key,src])=>{
 const img=new Image();img.src=String(src);await img.decode();pics.set(key,img);
})).then(()=>{document.querySelector<HTMLButtonElement>('#reset')!.onclick=reset;reset()});
