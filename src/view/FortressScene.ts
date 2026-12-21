import {hasFigure} from './FullFigure';
import {faceKey} from './Insignia';
import {beast} from '../systems/duties';
import {Motion} from './Motion';
import {activity,type Activity} from '../systems/activity';
import {openingImages,legacyImages} from '../services/art';
import {paintMarsh,villageArt,marshKey,baseOffset} from './Marsh';
export const density=Math.min(2,Math.max(1,window.devicePixelRatio||1));
import {islandTexture,drawLake,terrainShadow,turfBank} from './IslandSurface';
import {SurveyGrid} from './SurveyGrid';
import {islandArt,crest} from '../data/islandArt';
import {courtyards,villageKey} from '../data/courtyards';
import {finishSurface,ridges,terrace} from './Landscape';
import Phaser from 'phaser';
import {DENSE_ART} from '../data/denseArt';
import {FORTRESS_SCENERY,BRIDGE_GROUPS,sceneryAt} from '../data/maps/denseFortress';
import {makeTerrainMaterials} from './TerrainMaterials';
import {SCENE_LANDMARKS,MOUNTAIN_SCENERY} from '../data/maps/qingling';
import {ATLAS_CELLS} from '../data/art';
import {World,footprint,type Tile} from '../systems/world';
import {heroDefinitions,SIZE,type BuildingKind} from '../data/rules';
export const project=(x:number,y:number,z=0)=>({x:(x-y)*32+2048,y:(x+y)*16-z*16+80});
export class FortressScene extends Phaser.Scene {
 private get modern(){return (this.world.state.mapVersion??1)>=4;}
 grid=false;
 private snowy=false;
 get zoom(){return this.cameras.main.zoom/density;}
 get marsh(){return this.world.state.mapVersion===6;}
 chosen:number|null=null;
 private arrow!:Phaser.GameObjects.Graphics;
 private motion=new Motion();
 private cleared=0;
 private cues:string[]=[];
 onBeat: (job:Activity)=>void=()=>{};
 private cast:World|null=null;
 refreshParty(){
  this.chosen=null;this.cast=this.world;this.cues=[];this.elapsed=0;
  this.heroes.forEach(sprite=>sprite.destroy());
  this.heroes=this.world.state.heroes.map(h=>{
   const sprite=this.add.image(0,0,this.heroTexture(h.id)).setOrigin(.5,1).setInteractive({pixelPerfect:true,alphaTolerance:40});
   sprite.on('pointerup',()=>this.pickSprite(h.x,h.y,h.id));return sprite;
  });
 }
 heroTexture(id:number){
  const {name,portrait:cell}=this.world.people[id];
  if(this.marsh)return faceKey(name,cell);
  if(cell===undefined)return 'dense-hero-'+(this.marsh?[0,1,2,3,5,6,7][id%7]:id%8);
  return cell<16?'man'+cell:'support'+(cell-16);
 }

 private guests:{sprite:Phaser.GameObjects.Image;tag:Phaser.GameObjects.Text}[]=[];
 private showVisitors(){
  const w=this.world,s=w.state,list=s.campaign?.roads?.visitors??[];
  while(this.guests.length>list.length){
   const {sprite,tag}=this.guests.pop()!;sprite.destroy();tag.destroy();
  }
  list.forEach((v,i)=>{
   const {sprite,tag}=this.guests[i]??={sprite:this.add.image(0,0,'dense-hero-0').setOrigin(32/104,52/60),
    tag:this.add.text(0,0,'',{fontSize:'14px',color:'#fff1bf',backgroundColor:'#194941',padding:{x:4,y:2}}).setOrigin(.5,1)};
   if(!sprite.input){
    const visit=()=>{const guest=this.world.state.campaign?.roads?.visitors[i];if(guest)this.pickSprite(guest.x,guest.y,null)};
    sprite.setInteractive({pixelPerfect:true,alphaTolerance:40}).on('pointerup',visit);
    tag.setInteractive().on('pointerup',visit);
   }
   const p=project(v.x,v.y,w.tile(v.x,v.y).z),next=w.tiles[v.path[0]];
   const dest=next?project(next.x,next.y,next.z):p;
   const tick=s.tick+this.elapsed/100,f=tick%2/2;
   const job=next?'walk':s.buildings.find(b=>b.id===v.building)?.kind==='tavern'?'drink':'trade';
   const key=this.motion.draw(this,400+i,faceKey(v.name),job,Math.floor(tick*(next?2:1))%12,dest.x<p.x,v.name);
   sprite.setTexture(key).setScale(key.startsWith('figure-')?.225:.45)
    .setPosition(p.x+(dest.x-p.x)*f,p.y+18+(dest.y-p.y)*f).setDepth(v.x+v.y+2.3);
   tag.setText('客 · '+v.name).setPosition(sprite.x,sprite.y-46).setDepth(900);
  });
 }
 private gridLayer!:SurveyGrid;
 private ghost!:Phaser.GameObjects.Image;
 private plots!:Phaser.GameObjects.Graphics;
 private lastPreview='';
 world!:World; onSelect:(x:number,y:number,hero:number|null)=>void=()=>{}; onScenery:(name:string)=>void=()=>{}; ready:()=>void=()=>{};
 terrainObjects:Phaser.GameObjects.GameObject[]=[];
 objects:Phaser.GameObjects.GameObject[]=[]; heroes:Phaser.GameObjects.Image[]=[];
 marker!:Phaser.GameObjects.Graphics; selected:{x:number;y:number}|null=null; preview:BuildingKind|null=null;
 private spritePicked=false;
 private start={x:0,y:0};private moved=false;private pinch=0;private elapsed=0; speed=0;
 private legacyPrepared=false;
 onStatus:(message:string)=>void=()=>{};
 onFailure:(error:unknown)=>void=()=>{};
 create(){
  this.prepare().catch(error=>this.onFailure(error));
 }
 async prepareLegacy(){
  if(this.legacyPrepared)return;
  await legacyImages(this.textures,(n,total)=>this.onStatus('讀取舊地圖 '+n+' / '+total));
 const atlas=this.textures.get('fortress-atlas').getSourceImage() as HTMLImageElement;
 ATLAS_CELLS.forEach(([key,w,h],i)=>{if(key==='boat')return;const texture=this.textures.createCanvas(key,w,h)!;texture.getContext().imageSmoothingEnabled=true;texture.getContext().imageSmoothingQuality='high';texture.getContext().drawImage(atlas,(i%4)*atlas.width/4,Math.floor(i/4)*atlas.height/4,atlas.width/4,atlas.height/4,0,0,w,h);texture.refresh();});
 const mountains=this.textures.get('mountain-atlas').getSourceImage() as HTMLImageElement;
 MOUNTAIN_SCENERY.forEach(m=>{const texture=this.textures.createCanvas(m.key,m.width,m.height)!;texture.getContext().imageSmoothingEnabled=true;texture.getContext().imageSmoothingQuality='high';texture.getContext().drawImage(mountains,(m.cell%2)*mountains.width/2,Math.floor(m.cell/2)*mountains.height/2,mountains.width/2,mountains.height/2,0,0,m.width,m.height);texture.refresh();});
 const dense=this.textures.get('dense-atlas').getSourceImage() as HTMLImageElement;
 DENSE_ART.forEach(([key,w,h],i)=>{const texture=this.textures.createCanvas('dense-'+key,w,h)!;texture.getContext().imageSmoothingEnabled=true;texture.getContext().imageSmoothingQuality='high';texture.getContext().drawImage(dense,(i%4)*dense.width/4,Math.floor(i/4)*dense.height/4,dense.width/4,dense.height/4,0,0,w,h);texture.refresh();});
 const sheet=this.textures.get('courtyards').getSourceImage() as HTMLImageElement;
 courtyards.forEach(([key,w,h],i)=>{
  const texture=this.textures.createCanvas('village-'+key,w,h)!;
  const ctx=texture.getContext(),cw=sheet.width/4,ch=sheet.height/4;
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(sheet,i%4*cw+2,Math.floor(i/4)*ch+2,cw-4,ch-4,0,0,w,h);
  texture.refresh();
 });
 const island=this.textures.get('island').getSourceImage() as HTMLImageElement;
 for(const [key,x,y,w,h,width,height] of islandArt){
  const texture=this.textures.createCanvas('island-'+key,width,height)!;
  const ctx=texture.getContext();
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(island,x,y,w,h,0,0,width,height);
  texture.refresh();
 }
  this.legacyPrepared=true;
 }
 private async prepare(){
  await openingImages(this.textures,(n,total)=>this.onStatus('準備圖像 '+n+' / '+total));
  if(!this.marsh)await this.prepareLegacy();
  this.onStatus('繪製地圖…');
  // Allow the title screen to paint before generating the static terrain.
  await new Promise<void>(resolve=>window.setTimeout(resolve,30));
  villageArt(this);
 const heroAtlas=this.textures.get('dense-heroes-atlas').getSourceImage() as HTMLImageElement;
 heroDefinitions.forEach((_,i)=>{const texture=this.textures.createCanvas('dense-hero-'+i,96,132)!;texture.getContext().imageSmoothingEnabled=true;texture.getContext().imageSmoothingQuality='high';texture.getContext().drawImage(heroAtlas,(i%4)*heroAtlas.width/4,Math.floor(i/4)*heroAtlas.height/2,heroAtlas.width/4,heroAtlas.height/2,0,0,96,132);texture.refresh();});
 const shadow=this.textures.createCanvas('contact-shadow',128,64)!;
 const shade=shadow.getContext();
 shade.scale(1,.5);
 const gradient=shade.createRadialGradient(64,64,12,64,64,64);
 gradient.addColorStop(0,'#151808ad');gradient.addColorStop(.72,'#15180858');gradient.addColorStop(1,'#15180800');
 shade.fillStyle=gradient;shade.fillRect(0,0,128,128);shadow.refresh();
 this.input.addPointer(2);this.cameras.main.setBackgroundColor('#233e38');
 this.refreshTerrain();
 this.ghost=this.add.image(0,0,'land-farmland').setOrigin(.5,1).setAlpha(.67).setDepth(990).setVisible(false);
 this.plots=this.add.graphics().setDepth(-.7);
 const clinic=this.textures.createCanvas('infirmary',270,270)!;
 const ctx=clinic.getContext();
 ctx.drawImage(this.textures.get('village82').getSourceImage() as HTMLCanvasElement,25,25,220,240);
 ctx.fillStyle='#8d2422';ctx.fillRect(112,110,57,64);ctx.fillStyle='#ffe5a1';ctx.font='bold 48px serif';ctx.fillText('醫',116,158);clinic.refresh();
 this.arrow=this.add.graphics().setDepth(1100).setVisible(false);
 this.arrow.lineStyle(2,0x42200e).fillStyle(0xffbc24);
 const tip=[{x:-12,y:-13},{x:0,y:-9},{x:12,y:-13},{x:0,y:2}];
 this.arrow.fillPoints(tip,true).strokePoints(tip,true);
 this.arrow.lineStyle(2,0xfff6bc).beginPath().moveTo(-8,-10).lineTo(0,-6).lineTo(8,-10).strokePath();
 this.marker=this.add.graphics().setDepth(-.1);this.refreshBuildings();this.refreshParty();
 this.center();this.scale.on('resize',()=>this.center());this.input.on('pointerdown',(p:Phaser.Input.Pointer)=>{if(p.event?.target!==this.game.canvas)return;this.start={x:p.x,y:p.y};this.moved=false;this.pinch=0;});
 this.input.on('pointermove',(p:Phaser.Input.Pointer)=>{if(p.event?.target!==this.game.canvas)return;const touches=this.input.manager.pointers.filter(q=>q.isDown);if(touches.length>1){const distance=Phaser.Math.Distance.Between(touches[0].x,touches[0].y,touches[1].x,touches[1].y);if(this.pinch)this.zoomAt(this.zoom*distance/this.pinch,(touches[0].x+touches[1].x)/2,(touches[0].y+touches[1].y)/2);this.pinch=distance;this.moved=true;return;}if(p.isDown){if(Math.hypot(p.x-this.start.x,p.y-this.start.y)>7*density)this.moved=true;const c=this.cameras.main;c.scrollX-=(p.x-p.prevPosition.x)/c.zoom;c.scrollY-=(p.y-p.prevPosition.y)/c.zoom;}});
 this.input.on('pointerup',(p:Phaser.Input.Pointer)=>{if(p.event?.target!==this.game.canvas){this.spritePicked=false;return;}if(this.spritePicked){this.spritePicked=false;return;}if(this.moved||this.pinch){this.pinch=0;return;}const v=this.cameras.main.getWorldPoint(p.x,p.y);let best:Tile|undefined;
 for(const t of this.world.tiles){const point=project(t.x,t.y,t.z);if(Math.abs(v.x-point.x)/32+Math.abs(v.y-point.y-16)/16<=1&&(!best||t.x+t.y>best.x+best.y))best=t;}
 if(best){let hero:number|null=null;let distance=25;for(const h of this.world.state.heroes){const pos=project(h.x,h.y,this.world.tile(h.x,h.y).z);const dist=Math.hypot(v.x-pos.x,v.y-(pos.y+2));if(dist<distance){hero=h.id;distance=dist;}}this.selected={x:best.x,y:best.y};const scenery=this.world.state.mapVersion===4?sceneryAt(best.x,best.y):null;if(scenery&&scenery.key!=='plot'&&hero===null&&!this.preview)this.onScenery(scenery.name);else this.onSelect(best.x,best.y,hero);}});
 this.input.on('wheel',(_p:unknown,_o:unknown,_dx:number,dy:number)=>this.zoomAt(this.zoom*(dy>0?.9:1.1),this.input.activePointer.x,this.input.activePointer.y));this.ready();}
 refreshTerrain(){this.cleared=this.world.state.cleared?.length??0;this.lastPreview="reset";this.selected=null;this.terrainObjects.forEach(o=>o.destroy());this.terrainObjects=[];if(this.textures.exists('ground'))this.textures.remove('ground');
 this.gridLayer?.destroy();
 this.gridLayer=new SurveyGrid(this);
 // A read-only map need not retain CanvasTexture's extra 34 MiB pixel copy.
 const ground=document.createElement('canvas');
 ground.width=4096;ground.height=2200;
 const ctx=ground.getContext('2d');
 if(!ctx)throw Error('瀏覽器無法建立地圖畫布');
 const publish=()=>{
  this.gridLayer.finish();
  this.textures.create('ground',ground)!.add('__BASE',0,0,0,ground.width,ground.height);
  this.terrainObjects.push(this.add.image(0,0,'ground').setOrigin(0).setDepth(-1));
 };
 if(this.marsh){
  this.snowy=!!this.world.date?.winter;
  paintMarsh(ctx,this.world,project,this.gridLayer,this.snowy);
  publish();
  return;
 }
 const materials=this.modern?makeTerrainMaterials(ctx):new Map<string,CanvasPattern>();if(!this.modern)for(const kind of ['plain','forest','hill','rock','road','river']){const swatch=document.createElement('canvas');swatch.width=32;swatch.height=16;const sc=swatch.getContext('2d')!;sc.fillStyle=kind==='river'?'#357b87':kind==='road'?'#b5a079':kind==='rock'?'#7a806b':'#778b49';sc.fillRect(0,0,32,16);sc.drawImage(this.textures.get(kind).getSourceImage() as HTMLImageElement,16,8,32,16,0,0,32,16);materials.set(kind,ctx.createPattern(swatch,'repeat')!);}

 const island=this.world.state.mapVersion===5;
 if(island){
  const meadow=islandTexture(ctx,false);
  for(const key of ['plain','hill','river','forest','rock'])materials.set(key,meadow);
 }
 for(const t of [...this.world.tiles].sort((a,b)=>a.x+a.y-b.x-b.y)){const p=project(t.x,t.y,t.z);const image=this.textures.get(t.kind).getSourceImage() as HTMLImageElement;
 // v3 uses shared corners for all land, so foothills and building ground meet continuously.
 if((this.world.state.mapVersion??1)>=3){const corner=(x:number,y:number)=>{const neighbors=[[x,y],[x-1,y],[x,y-1],[x-1,y-1]].filter(([xx,yy])=>xx>=0&&yy>=0&&xx<SIZE&&yy<SIZE).map(([xx,yy])=>this.world.tile(xx,yy));const z=neighbors.some(n=>n.kind==='river')?0:neighbors.reduce((a,n)=>a+n.z,0)/Math.max(1,neighbors.length);return project(x,y,z);};const points=[corner(t.x,t.y),corner(t.x+1,t.y),corner(t.x+1,t.y+1),corner(t.x,t.y+1)];const minX=Math.min(...points.map(v=>v.x)),minY=Math.min(...points.map(v=>v.y)),maxX=Math.max(...points.map(v=>v.x)),maxY=Math.max(...points.map(v=>v.y));ctx.save();ctx.beginPath();points.forEach((v,i)=>i?ctx.lineTo(v.x,v.y):ctx.moveTo(v.x,v.y));ctx.closePath();ctx.fillStyle=t.kind==='river'?'#357b87':t.kind==='road'?'#b5a079':t.kind==='rock'?'#7a806b':'#778b49';ctx.fill();ctx.strokeStyle=this.world.state.mapVersion===5?materials.get(t.kind)!:ctx.fillStyle;ctx.lineWidth=1;ctx.stroke();ctx.clip();ctx.fillStyle=materials.get(t.kind)!;ctx.fill();
 if(t.kind!=='rock')this.gridLayer.add(t.x,t.y,points);
 if(this.modern&&(!island||t.kind==='road'))finishSurface(ctx,t,points,(x,y)=>this.world.tile(x,y));
 ctx.restore();
 continue;}
 // Natural mountains use a continuous corner mesh, avoiding stair-step cubes.
 if(t.kind==='rock'&&this.world.state.mapVersion===2){const corner=(x:number,y:number)=>{const cells=[[x,y],[x-1,y],[x,y-1],[x-1,y-1]].map(([xx,yy])=>this.world.tile(xx,yy)).filter(Boolean);const height=cells.reduce((sum,c)=>sum+c.z,0)/cells.length;return project(x,y,height);};const points=[corner(t.x,t.y),corner(t.x+1,t.y),corner(t.x+1,t.y+1),corner(t.x,t.y+1)];for(const [a,b,shade] of [[1,2,'#58614f'],[2,3,'#68725b']] as [number,number,string][]){const pa=points[a],pb=points[b];const bottomA=project(t.x+(a===1?1:a===2?1:0),t.y+(a===1?0:1),0),bottomB=project(t.x+(b===1?1:b===2?1:0),t.y+(b===1?0:1),0);ctx.fillStyle=shade;ctx.beginPath();ctx.moveTo(pa.x,pa.y);ctx.lineTo(pb.x,pb.y);ctx.lineTo(bottomB.x,bottomB.y);ctx.lineTo(bottomA.x,bottomA.y);ctx.closePath();ctx.fill();}ctx.save();ctx.beginPath();points.forEach((v,i)=>i?ctx.lineTo(v.x,v.y):ctx.moveTo(v.x,v.y));ctx.closePath();ctx.fillStyle='#737c66';ctx.fill();ctx.clip();for(let k=0;k<32;k++){const xx=p.x-32+((k*17+t.x*11)%64),yy=p.y-20+((k*13+t.y*7)%65);ctx.strokeStyle=k%3?'#46594755':'#bcc09a55';ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx+7,yy-3);ctx.stroke();}ctx.restore();continue;}
 if(t.kind!=='rock')this.gridLayer.add(t.x,t.y,[p,{x:p.x+32,y:p.y+16},{x:p.x,y:p.y+32},{x:p.x-32,y:p.y+16}]);
 // Expose cliff faces only at a real height difference, not under every grass tile.
 for(const [dx,dy,shade] of [[1,0,'#545c50'],[0,1,'#828573']] as [number,number,string][]){const neighbor=this.world.tiles[(t.y+dy)*SIZE+t.x+dx];const drop=Math.max(0,t.z-(neighbor?.z??0))*16;if(drop){const left=dx===0;const ax=p.x+(left?-32:32),ay=p.y+16;ctx.fillStyle=shade;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(p.x,p.y+32);ctx.lineTo(p.x,p.y+32+drop);ctx.lineTo(ax,ay+drop);ctx.closePath();ctx.fill();ctx.save();ctx.clip();for(let k=0;k<55;k++){const f=((t.x*17+t.y*31+k*13)%97)/97,hh=((k*19+t.x*11)%101)/101;const xx=ax+(p.x-ax)*f,yy=ay+(p.y+32-ay)*f+hh*drop;ctx.strokeStyle=k%3===0?'#c0b99c66':'#2e3d355c';ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx+5+(k%8),yy-2);ctx.stroke();}ctx.restore();}}
 ctx.drawImage(image,0,0,64,32,p.x-32,p.y,64,32);
 if(t.kind==='road'){ctx.save();ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+32,p.y+16);ctx.lineTo(p.x,p.y+32);ctx.lineTo(p.x-32,p.y+16);ctx.closePath();ctx.clip();for(let a=0;a<5;a++)for(let b=0;b<5;b++){const sx=p.x+(a-b)*7,sy=p.y+3+(a+b)*3.5;ctx.fillStyle=['#b1a68c','#c1b397','#a79e87'][(a+b+t.x+t.y)%3];ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+6,sy+3);ctx.lineTo(sx,sy+6);ctx.lineTo(sx-6,sy+3);ctx.closePath();ctx.fill();}ctx.restore();}
 if(t.kind==='river'){ctx.strokeStyle='#a4d7c44a';ctx.beginPath();ctx.moveTo(p.x-15,p.y+17);ctx.lineTo(p.x-7,p.y+17);ctx.moveTo(p.x+3,p.y+3);ctx.lineTo(p.x+18,p.y+11);ctx.stroke();}
 }
 if(this.world.state.mapVersion===4){
  for(const t of this.world.tiles){
   if(t.x<20||t.x>40||t.y<20||t.y>40)continue;
   const p=project(t.x,t.y,t.z);
   const below=this.world.tile(t.x,t.y+1);
   if(t.z===below.z+1&&below.kind!=='river'&&t.y<40){
    terrace(ctx,project(t.x,t.y+1,t.z),below.kind==='road'&&(t.kind==='road'||t.x%5===0));
   }
   if(t.kind!=='plain')continue;
   const bank=this.world.near(t.x,t.y,'river',1);
   const border=t.x===20||t.y===20||t.y===40||t.x===40;
   const n=(t.x*47+t.y*29+t.x*t.y*13)%97;
   if(!bank&&!border&&n>34)continue;
   const size=bank?23+n%16:border?45+n%16:24+n%19;
   const leaf=this.textures.get(bank?'village-willow':n%4===0?'village-blossom':n%3?'village-pine':'undergrowth').getSourceImage() as HTMLCanvasElement;
   ctx.drawImage(leaf,p.x-size/2+(n%19-9),p.y+23-size,size,size);
  }
 }
 if(island){
  for(const t of this.world.tiles){
   if(t.kind==='rock'||t.kind==='road')terrainShadow(ctx,project(t.x,t.y,t.z),t.kind==='rock');
  }
  drawLake(ctx,this.world.tiles,islandTexture(ctx,true),project);
  for(const t of this.world.tiles){
   if(t.kind!=='plain'&&t.kind!=='road')continue;
   const p=project(t.x,t.y,t.z);
   const next=this.world.tile(t.x,t.y+1);
   if(next&&t.z-next.z===1&&next.kind!=='river'){
    if(t.x>=21&&t.x<=30){
     terrace(ctx,project(t.x,t.y+1,t.z),t.kind==='road'||next.kind==='road');
    }else{
     const edge=project(t.x,t.y+1,t.z);
     turfBank(ctx,edge);
    }
   }
   // Small, non-blocking grass on building land. Keep taller plants on the shore.
   const seed=(t.x*113+t.y*71+t.x*t.y*3)%97;
   const bank=this.world.near(t.x,t.y,'river',1);
   if(t.kind==='road'||this.world.at(t.x,t.y)||seed>(bank?72:6)||t.y===29||t.y===25)continue;
   const key=bank?['village-willow','village-pine','village-blossom','undergrowth'][seed%4]:'undergrowth';
   const size=bank?29+seed%23:17+seed%7;
   ctx.drawImage(this.textures.get(key).getSourceImage() as HTMLCanvasElement,p.x-size/2,p.y+22-size,size,size);
  }
 }
 publish();
 if(this.world.state.mapVersion===4){
  for(const [x,y,width] of ridges){
   const t=this.world.tile(x,y);
   if(t.kind!=='rock')continue;
   const p=project(x,y,t.z);
   this.terrainObjects.push(this.add.image(p.x,p.y+38,(x+y)%3?'village-peak':'village-pine')
    .setDisplaySize(width,width*.85).setOrigin(.5,1).setFlipX(x%2===0).setDepth(x+y+.6));
  }
 }
 for(const t of this.world.tiles){
 if(this.world.state.mapVersion===4&&t.x>=42&&t.x<=44&&t.y>=27&&t.y<=31){
  const p=project(t.x,t.y,t.z);
  if(t.kind==='rock')this.terrainObjects.push(this.add.image(p.x,p.y+6,'dense-outcrop').setScale(.55).setDepth(.1));
  continue;
 }
 if(this.world.state.mapVersion===5&&t.kind==='rock'){
  const p=project(t.x,t.y,t.z);
  const n=((t.x*59+t.y*113+t.x*t.y*19)%103);
  const central=t.x>=18&&t.x<=28&&t.y>=16&&t.y<=22;
  if(central){
   const feature=crest.find(([x,y])=>x===t.x&&y===t.y);
   if(feature){
    const [,,key,w,h]=feature;
    this.terrainObjects.push(this.add.image(p.x,p.y+47,'island-'+key)
     .setDisplaySize(w,h).setOrigin(.5,1).setDepth(t.x+t.y+.35));
   }else{
    this.terrainObjects.push(this.add.image(p.x,p.y+34,n%3?'island-slope':'village-pine')
     .setDisplaySize(95,58).setFlipX(n%2===0).setOrigin(.5,1).setDepth(1));
   }
  }else if(n<38){
   const key=['slope','twins','ledge','spire'][n%4];
   const width=95+n*2;
   this.terrainObjects.push(this.add.image(p.x,p.y+28,'island-'+key)
    .setDisplaySize(width,width*(key==='spire'?.85:key==='twins'?.72:.54))
    .setOrigin(.5,1).setDepth(t.x+t.y+.1));
  }else{
   this.terrainObjects.push(this.add.image(p.x,p.y+20,n%2?'dense-outcrop':'village-pine')
    .setDisplaySize(79,43).setOrigin(.5,1).setDepth(t.x+t.y-.2));
  }
  continue;
 }
 if(t.kind==='forest'){const p=project(t.x,t.y,t.z);this.terrainObjects.push(this.add.image(p.x,p.y+15,this.modern?['village-pine','dense-tree','village-willow','dense-tree','village-pine'][(t.x*3+t.y)%5]:this.artKey('tree')).setOrigin(.5,1).setTint(this.modern?0xd4dec2:0xffffff).setFlipX(t.x%2===0).setDisplaySize(44+((t.x*7+t.y)%7)*6,49+((t.x*7+t.y)%7)*6).setDepth(t.x+t.y+.4));}else if(t.kind==='rock'&&(this.modern||(t.x*7+t.y*13)%4===0)){const p=project(t.x,t.y,t.z);this.terrainObjects.push(this.add.image(p.x,p.y+24,this.artKey('outcrop')).setOrigin(.5,1).setScale(this.modern?.68+(t.x*17+t.y*3)%7*.08:t.z>=4?1.8:1.15).setDepth(t.x+t.y+.3));}else if(this.world.state.mapVersion!==5&&t.kind==='plain'&&(t.x*19+t.y*7)%(this.modern?11:23)===0&&!this.world.at(t.x,t.y)){const p=project(t.x,t.y,t.z);this.terrainObjects.push(this.add.image(p.x,p.y+24,'undergrowth').setOrigin(.5,1).setDepth(t.x+t.y+.2));}}

 if(this.world.state.mapVersion===2||this.world.state.mapVersion===3){for(const m of MOUNTAIN_SCENERY.filter(m=>this.world.state.mapVersion!==3||m.key!=='eastcliff')){const p=project(m.x,m.y,this.world.state.mapVersion===3?Math.min(m.z,2):m.z);this.terrainObjects.push(this.add.image(p.x,p.y+32,m.key).setOrigin(.5,1).setScale(this.world.state.mapVersion===3?.8:1).setDepth(m.x+m.y+(m.cell===3?-1:.5)));}}
 if(this.world.state.mapVersion===2){for(const mark of SCENE_LANDMARKS.filter(m=>m.name==='河谷沃田'||m.name==='青嶺後山')){const p=project(mark.x,mark.y,mark.z);this.terrainObjects.push(this.add.text(p.x,p.y-35,mark.name,{fontFamily:'serif',fontSize:'12px',color:'#e5dbb5',backgroundColor:'#23352cc9',padding:{x:7,y:4}}).setOrigin(.5).setDepth(800).setAlpha(.8));}}
 }
 private pickSprite(x:number,y:number,hero:number|null,name?:string){if(this.input.activePointer.event?.target!==this.game.canvas)return;if(this.moved||this.pinch)return;this.spritePicked=true;this.selected={x,y};if(name&&!this.preview)this.onScenery(name);else this.onSelect(x,y,hero);}
 placementKey(kind:string,x:number,y:number){
  if(kind==='clinic')return 'infirmary';
  if(this.marsh)return marshKey(kind,x,y,this.snowy);
  if(this.world.state.mapVersion===5){
   if(kind==='housing')return (x+y)%2?'island-cottage':'island-court';
   if(['headquarters','farmland','fishery'].includes(kind))return 'island-'+kind;
  }
  const key=this.modern?villageKey(kind,x,y):null;
  return key?'village-'+key:this.artKey(kind);
 }
 artKey(key:string){return this.textures.exists('dense-'+key)?'dense-'+key:key;}
 focusOfficer(id:number){
  const h=this.world.state.heroes.find(h=>h.id===id)!;
  const p=project(h.x,h.y,this.world.tile(h.x,h.y).z);
  this.selected={x:h.x,y:h.y};
  const c=this.cameras.main;
  c.centerOn(p.x+Math.min(135*density,c.width*.17)/c.zoom,p.y);
 }
 center(){
 if(this.marsh){
  const p=project(30,30);
  this.cameras.main.setZoom(density*(innerWidth<700?.78:innerHeight<520?.87:1.05)).centerOn(p.x,p.y+8);
  return;
 }
 if(this.world.state.mapVersion===5){
  const phone=innerHeight<500;
  const p=project(26,28,phone?5:3);
  this.cameras.main.setZoom(density*(phone?.72:Phaser.Math.Clamp(innerWidth/1360,.72,1.1))).centerOn(p.x,p.y);
  return;
 }
 const dense=this.world.state.mapVersion===4;const p=dense?project(29,29,innerHeight<500?3:0):project(27,26,2);this.cameras.main.setZoom(density*(dense?(innerWidth<1050?1:1.1):(innerWidth<1050?1.05:1.4)));this.cameras.main.centerOn(p.x,p.y);}
 zoomAt(zoom:number,x=this.scale.width/2,y=this.scale.height/2){
  const c=this.cameras.main,next=density*Phaser.Math.Clamp(zoom,.35,2);
  // Use the zoom ratio directly. Phaser rebuilds the camera matrix at render time.
  const shift=1/c.zoom-1/next;
  c.scrollX+=(x-c.centerX)*shift;c.scrollY+=(y-c.centerY)*shift;
  c.setZoom(next);
 }
 private progressLabels=new Map<number,Phaser.GameObjects.Text>();
 updateProgress(){
  for(const b of this.world.state.buildings){
   this.progressLabels.get(b.id)?.setText(Math.floor(b.progress*100)+'%');
  }
 }
 refreshBuildings(){this.progressLabels.clear();this.objects.forEach(o=>o.destroy());this.objects=[];
 if(this.world.state.mapVersion===4)for(const s of FORTRESS_SCENERY){if(s.key==='plot'&&this.world.state.buildings.some(b=>b.x<s.x+s.width&&b.y<s.y+s.height&&b.x+footprint(b.kind)>s.x&&b.y+footprint(b.kind)>s.y))continue;const p=project(s.x+(s.width-1)/2,s.y+(s.height-1)/2,this.world.tile(s.x,s.y).z);const prop=this.add.image(p.x,p.y+25,this.placementKey(s.key,s.x,s.y)).setOrigin(.5,1).setDepth(s.key==='plot'?-.5:s.x+s.y+1);
 if(prop.texture.key==='village-pine')prop.setDisplaySize(76,62);
 if(s.key.startsWith('wall')||s.key==='gate'){
  const gate=s.key==='gate';
  prop.setY(project(s.x,s.y,0).y+32);
  if(s.y===19)prop.setFlipX(gate);
 }
 if(s.key!=='plot')prop.setInteractive({pixelPerfect:true,alphaTolerance:40}).on('pointerup',()=>this.pickSprite(s.x,s.y,null,s.name));this.objects.push(prop);}
 for(const b of this.world.state.buildings){let flip=false,groupedBridge=false;
 if(this.world.state.mapVersion===4&&b.kind==='bridge'){const group=BRIDGE_GROUPS.find(g=>b.x>=g.x&&b.x<g.x+g.width&&b.y>=g.y&&b.y<g.y+g.height);if(group&&Array.from({length:group.width*group.height},(_,i)=>this.world.at(group.x+i%group.width,group.y+Math.floor(i/group.width))).every(cell=>cell?.kind==='bridge'&&cell.progress===1)){if(b.x!==group.x||b.y!==group.y)continue;flip=group.flip;groupedBridge=true;}}
 if(this.marsh){
  const offset=(footprint(b.kind)-1)/2;
  const p=project(b.x+offset,b.y+offset,this.world.tile(b.x,b.y).z);
  if(!['farmland','fence','road','bridge'].includes(b.kind)){
   const w=b.kind==='housing'?56:94;
   this.objects.push(this.add.image(p.x+2,p.y+18,'contact-shadow').setDisplaySize(w,w*.45).setAlpha(.66).setDepth(-.3));
  }
  const img=this.add.image(p.x,p.y+baseOffset(b.kind),this.placementKey(b.kind,b.x,b.y))
   .setScale(1/3).setOrigin(.5,1).setDepth(b.x+b.y+2).setAlpha(b.progress<1?.61:1);
  if(b.kind==='bridge'&&(this.world.tile(b.x-1,b.y)?.kind==='river'||this.world.tile(b.x+1,b.y)?.kind==='river')&&b.x!==30)img.setFlipX(true);
  img.setInteractive({pixelPerfect:true,alphaTolerance:40}).on('pointerup',()=>this.pickSprite(b.x,b.y,null));
  this.objects.push(img);
  if(b.progress<1){const label=this.add.text(p.x,p.y-12,Math.floor(b.progress*100)+'%',{fontSize:'14px',backgroundColor:'#253140'}).setOrigin(.5).setDepth(890);this.progressLabels.set(b.id,label);this.objects.push(label);}
  continue;
 }
 const offset=this.world.state.mapVersion===5?(footprint(b.kind)-1)/2:this.modern&&b.kind==='housing'?0:.5;
 const p=project(b.x+offset,b.y+offset,this.world.tile(b.x,b.y).z);if(this.modern&&!['bridge','road','fence'].includes(b.kind)){
  const width=b.kind==='housing'?94:142;
  this.objects.push(this.add.image(p.x+3,p.y+3,'contact-shadow').setDisplaySize(width,width*.45).setAlpha(.58).setDepth(-.25));
 }
 const image=this.add.image(p.x,p.y+32,this.placementKey(b.kind,b.x,b.y)).setFlipX(flip).setOrigin(.5,1).setDepth(b.x+b.y+2).setAlpha(b.progress<1?.6:1);if(b.kind==='housing'&&this.world.state.mapVersion===4)image.setScale(b.x===27&&b.y===30?.7:1).setDepth(b.x+b.y+1);
 if(this.world.state.mapVersion===5){
  if(b.kind==='housing')image.setFlipX(b.x%4===0).setDepth(b.x+b.y+1);
  if(b.kind==='fishery'){
   // Extend the jetty toward the nearest open water without moving its land footprint.
   const bank=this.world.tiles.filter(t=>t.kind==='river'&&Math.abs(t.x-b.x)<=2&&Math.abs(t.y-b.y)<=2)
    .sort((a,c)=>Math.hypot(a.x-b.x-.5,a.y-b.y-.5)-Math.hypot(c.x-b.x-.5,c.y-b.y-.5))[0];
   if(bank){
    const water=project(bank.x,bank.y);
    image.setPosition(p.x+(water.x-p.x)*.58,p.y+32+(water.y-p.y)*.58).setFlipX(water.x<p.x);
   }
  }
 }
 if(b.kind==='fence'||(b.kind==='bridge'&&!groupedBridge))image.setScale(.52);image.setInteractive({pixelPerfect:true,alphaTolerance:40}).on('pointerup',()=>this.pickSprite(b.x,b.y,null));this.objects.push(image);
 if(this.modern&&!['road','bridge','fence','housing'].includes(b.kind)){const label=this.add.text(image.x,image.y-5-image.displayHeight*.96,({headquarters:'聚義堂',farmland:'農田',market:'市場',tavern:'酒館',barracks:'軍營','training-ground':'演武場',fishery:'漁場'} as Record<string,string>)[b.kind]??'',{fontFamily:'serif',fontSize:'14px',backgroundColor:'#191817f5',color:'#eee5c9',padding:{x:5,y:2}}).setOrigin(.5).setDepth(800);this.objects.push(label);}
 if(b.progress<1){const text=this.add.text(p.x,p.y-55,Math.round(b.progress*100)+'%',{fontSize:'13px',backgroundColor:'#172c29',color:'#efdca7'}).setOrigin(.5).setDepth(900);this.progressLabels.set(b.id,text);this.objects.push(text);}}}
 showForest=false;
 private drawBuildSites(){
  const {heroes,money,buildings}=this.world.state;
  const key=this.showForest?'forests':this.preview?[this.preview,money,buildings.length,...heroes.map(h=>h.y*SIZE+h.x)].join('/'):'';
  if(this.lastPreview===key)return;
  this.lastPreview=key;
  this.plots.clear();
  if(!this.preview&&!this.showForest)return;
  this.plots.fillStyle(0x8ce89d,.23).lineStyle(.8,0xe1f3b8,.28);
  for(const {x,y,z} of this.world.tiles){
   if(this.showForest?(this.world.tile(x,y).kind!=='forest'||this.world.at(x,y)):this.world.canBuild(this.preview!,x,y))continue;
   if(this.showForest)this.plots.fillStyle(({狼:0xffdc54,熊:0xb68aff,虎:0xff622e})[beast(this.world,y*SIZE+x)],.52).lineStyle(1.5,0xfff3b0,.95);
   const p=project(x,y,z);
   const diamond=[p,{x:p.x+32,y:p.y+16},{x:p.x,y:p.y+32},{x:p.x-32,y:p.y+16}];
   this.plots.fillPoints(diamond,true).strokePoints(diamond,true);
  }
 }
 update(_time:number,delta:number){if(!this.marker)return;this.elapsed+=Math.min(delta,250)*this.speed;while(this.elapsed>=100){this.world.advance(1);this.elapsed-=100;}
 if(this.cast!==this.world||this.heroes.length!==this.world.people.length)this.refreshParty();
 if(this.game.context instanceof CanvasRenderingContext2D)this.game.context.imageSmoothingQuality='medium';
 if(this.cleared!==(this.world.state.cleared?.length??0)||(this.marsh&&this.snowy!==this.world.date?.winter)){
  const selected=this.selected;
  this.refreshTerrain();this.refreshBuildings();this.selected=selected;
 }
 for(const h of this.world.state.heroes){
  const t=this.world.tile(h.x,h.y),p=project(h.x,h.y,t.z),sprite=this.heroes[h.id];
  if(h.busy==="被俘"||h.busy==="出使"){sprite.setVisible(false);continue}
  const job=activity(this.world,h),boat=job==='boat';
  const tick=this.world.state.tick+this.elapsed/100;
  const next=this.world.tiles[h.path[0]];
  let left=false;
  if(next&&this.world.walkable(next.x,next.y)){
   const dest=project(next.x,next.y,next.z);
   const slow=next.kind==='river'&&!this.world.at(next.x,next.y);
   const fraction=slow?Math.max(0,tick%6-4)/2:tick%2/2;
   left=dest.x<p.x;p.x+=(dest.x-p.x)*fraction;p.y+=(dest.y-p.y)*fraction;
  }
  const cycle=job==='walk'?6:job==='idle'?20:12;
  const phase=(tick+h.id*3.7)/cycle;
  const frame=Math.floor(phase%1*12);
  const view=this.cameras.main.worldView;
  if(p.x<view.left-90||p.x>view.right+90||p.y<view.top-90||p.y>view.bottom+90){sprite.setVisible(false);continue;}
  sprite.setVisible(true);
  const cue=job+Math.floor(phase+.5);
  if(this.speed&&job!=='idle'&&this.cues[h.id]!==cue)this.onBeat(job);
  this.cues[h.id]=cue;
  const pose=job==='write'&&this.world.state.buildings.some(b=>b.id===h.target&&b.kind==='clinic')?'clinic':job;
  const legacyBoat=boat&&!hasFigure(this.world.people[h.id].name);
  const key=legacyBoat?'boat':this.motion.draw(this,h.id,this.heroTexture(h.id),pose,frame,left,this.world.people[h.id].name,
   h.field?.animal??(h.field?beast(this.world,h.field.tile):undefined));
  if(sprite.texture.key!==key)sprite.setTexture(key);
  const scale=legacyBoat?1:(this.marsh&&h.id!==0?.45:.52);
  sprite.setOrigin(legacyBoat?.5:32/104,legacyBoat?1:52/60).setScale(key.startsWith('figure-')?scale/2:scale)
   .setPosition(p.x,p.y+18+(boat?2*Math.sin(phase*6.28):0))
   .setDepth(this.marsh?h.x+h.y+2.2:850+h.x+h.y);
  // Phaser flips around the texture centre. Mirror only symmetric boats.
  sprite.setFlipX(legacyBoat&&left);
 }
 this.showVisitors();
 const active=this.chosen===null?null:this.heroes[this.chosen];
 this.arrow.setVisible(!!active?.visible);
 if(active)this.arrow.setPosition(active.x,active.y-55-3*Math.sin(this.world.state.tick*.35)).setScale(1/this.zoom);
 this.gridLayer.draw(this.grid&&!this.preview&&this.zoom>.58);
 this.drawBuildSites();
 this.ghost.setVisible(false);
 if(this.preview&&this.selected){
  const {x,y}=this.selected;
  if(!this.world.canBuild(this.preview,x,y)){
   const offset=(footprint(this.preview)-1)/2;
   const p=project(x+offset,y+offset,this.world.tile(x,y).z);
   this.ghost.setTexture(this.placementKey(this.preview,x,y)).setPosition(p.x,p.y+(this.marsh?baseOffset(this.preview):32))
    .setScale(this.marsh?1/3:['bridge','fence'].includes(this.preview)?.52:1).setVisible(true);
  }
 }
 this.marker.clear();if(this.selected){const {x,y}=this.selected,n=this.preview&& !['road','fence','bridge','housing'].includes(this.preview)?2:1;const valid=!this.preview||!this.world.canBuild(this.preview,x,y);this.marker.lineStyle(2,valid?0xe6cb7c:0xe27d69,.9);for(let j=0;j<n;j++)for(let i=0;i<n;i++){if(x+i>=SIZE||y+j>=SIZE)continue;const p=project(x+i,y+j,this.world.tile(x+i,y+j).z);this.marker.strokePoints([{x:p.x,y:p.y},{x:p.x+32,y:p.y+16},{x:p.x,y:p.y+32},{x:p.x-32,y:p.y+16}],true);}}
 }
}
