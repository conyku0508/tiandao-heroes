import {liangshan} from './Liangshan';
import type {World} from '../systems/world';
import type {SurveyGrid} from './SurveyGrid';

type C=CanvasRenderingContext2D;
type Point={x:number;y:number};
type Project=(x:number,y:number,z?:number)=>Point;
function random(seed:number){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
function line(c:C,path:number[],color:string,width=1,fill=false){
 c.beginPath();c.moveTo(path[0],path[1]);
 for(let i=2;i<path.length;i+=2)c.lineTo(path[i],path[i+1]);
 if(fill){c.closePath();c.fillStyle=color;c.fill();}
 else{c.strokeStyle=color;c.lineWidth=width;c.stroke();}
}
const area=(c:C,path:number[],color:string)=>line(c,path,color,1,true);
function oval(c:C,x:number,y:number,w:number,h:number,fill:string){
 c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);c.fillStyle=fill;c.fill();
}
function swatch(c:C,base:string,water:boolean,seed:number){
 const sheet=document.createElement('canvas');sheet.width=512;sheet.height=384;
 const ctx=sheet.getContext('2d')!,rand=random(seed);
 ctx.fillStyle=base;ctx.fillRect(0,0,512,384);
 for(let i=0;i<800;i++){
  const r=rand()*24+6,x=rand()*512,y=rand()*384;
  const colour=rand()>.5?(water?'#80f2ea':'#edf597'):'#163944';
  for(const a of [x,x>256?x-512:x+512])for(const b of [y,y>192?y-384:y+384]){
   if(a+r<0||a-r>512||b+r<0||b-r>384)continue;
   const g=ctx.createRadialGradient(a,b,0,a,b,r);
   g.addColorStop(0,colour+(water?'16':'0c'));g.addColorStop(1,colour+'00');
   ctx.fillStyle=g;ctx.fillRect(a-r,b-r,2*r,2*r);
  }
 }
 for(let i=0;i<(water?1600:13500);i++){
  const x=rand()*512,y=rand()*384;
  if(water){
   const w=rand()*14+3;
   line(ctx,[x,y,x+w*.38,y-.9,x+w*.72,y+.4,x+w,y-.3],rand()>.4?'#b1f3f176':'#20547855',rand()+.35);
  }else{
   line(ctx,[x,y,x+rand()*3,y-rand()*1.6],rand()>.4?'#f4f6c037':'#21312226',.85);
  }
 }
 return c.createPattern(sheet,'repeat')!;
}
function tree(c:C,x:number,y:number,winter:boolean,r:()=>number){
 c.save();c.translate(x,y);const s=.75+r()*.52;c.scale(s,s);
 oval(c,3,0,12,4,'#23393348');
 line(c,[0,0,1,-12,-2,-27],'#513920',3);
 line(c,[-1,0,0,-14,-2,-26],'#bd9059',1);
 for(let j=0;j<9;j++){
  const a=(j%2?1:-1)*(5+r()*9),b=-13-j*1.9;
  line(c,[0,b+8,a*.68,b+4,a,b-3],'#64482f',1.5);
  line(c,[a*.68,b+4,a*.62,b-2,a*.8,b-6],'#79553b',1);
  if(winter&&j%3===1)continue;
  const k=1-j/15;
  for(let i=0;i<10;i++){
   const u=(a+(r()-.5)*12)*k,v=b+r()*7;
   oval(c,u,v,5*k,4*k,winter?'#6b8490':'#185137');
   oval(c,u-.4,v-1,4.8*k,3.7*k,winter?'#d4e2e5':r()>.6?'#468844':'#327645');
   oval(c,u-1,v-2,3.5*k,2.6*k,winter?'#fbfdf7':r()>.5?'#85b540':'#69a343');
  }
 }
 c.restore();
}
export function paintMarsh(c:C,w:World,project:Project,grid:SurveyGrid,winter:boolean){
 const r=random(251),sw=(hue:string,seed:number)=>swatch(c,hue,false,seed);
 const art=w.title==='梁山泊'?liangshan(c,w,project,winter):null;
 const ink=art?{plain:art.grass,forest:art.grass,hill:art.grass,rock:art.grass,river:art.lake,
  road:sw(winter?'#baa988':'#c6a368',56)}:{plain:sw(winter?'#e4edf2':'#72b962',22),forest:sw(winter?'#c6d7df':'#519550',32),
 hill:sw(winter?'#cfdae3':'#99ae66',3),rock:sw('#7d867e',23),river:swatch(c,winter?'#508fae':'#429fba',true,24),road:sw(winter?'#cdbc95':'#ddbc82',56)};
 const order=[...w.tiles].sort((a,b)=>a.x+a.y-b.x-b.y);
 for(const t of order){
  const {x,y,z,kind}=t,p=project(x,y,z);
  const pts=[p,{x:p.x+32,y:p.y+16},{x:p.x,y:p.y+32},{x:p.x-32,y:p.y+16}];
  if(kind!=='rock')grid.add(x,y,pts);
  c.save();c.translate(p.x,p.y);
  // The patterns are locked to world space, including the wake lines.
  c.beginPath();c.moveTo(0,0);c.lineTo(32,16);c.lineTo(0,32);c.lineTo(-32,16);c.closePath();
  c.save();c.translate(-p.x,-p.y);c.fillStyle=c.strokeStyle=ink[kind];c.lineWidth=1.7;c.stroke();c.fill();c.restore();
  art?.surface(t);
  for(const [dx,dy,s] of [[1,0,1],[0,1,-1],[0,-1,1],[-1,0,-1]]){
   const adj=w.tile(x+dx,y+dy);
   if(!adj||adj.x!==x+dx)continue;
   const front=dx+dy===1;
   const v=front?32:0;
   if(front&&z>adj.z){
    const h=16*(z-adj.z);
    area(c,[0,32,s*32,16,s*32,16+h,0,32+h],s>0?'#706048':'#94835a');
    for(let i=0;i<h;i+=5)line(c,[0,32+i,s*32,16+i],'#382d253b',1.2);
    for(let i=0;i<32;i+=2){
     const x=i*s,y=32-i*.5;
     const a=r()*4;
     line(c,[x,y,x,y+h],r()<.4?'#49392a55':'#b5aa8e77',2);
     oval(c,x,y+h-2,2+r()*3,1+r()*2,'#675741');
     oval(c,x,y+h-3,2+r()*2,1.4,winter?'#dbe2e6':'#a7a06a');
     oval(c,x,y+a-2,3,2.3,winter?'#e6eff1':'#95b350');
    }
    line(c,[0,32,s*32,16],winter?'#fcffff':'#c8d878',1);
   }
   if(!front&&adj.z>z&&kind!=='river'){
    area(c,[0,0,32*s,16,24*s,20,0,9],'#302f2938');
   }
   if(art)continue;
   if(kind==='river'&&adj.kind!=='river'){
    const a=front?-1:1;
    line(c,[0,v+4*a,32*s,16+4*a],'#89e6db9c',6);
    line(c,[0,v,32*s,16],winter?'#8f9996':'#90794b',3);
    line(c,[0,v+1.8*a,32*s,16+1.8*a],'#e3f5db',1.1);
    for(let i=0;i<9;i++){
     const d=r();oval(c,32*s*d,v+16*a*d+r()*2,1+r()*1.7,.9,r()<.5?'#63755a':'#d1c898');
    }
   }else if(kind==='road'&&adj.kind!=='road')line(c,[0,v,32*s,16],'#7b5b353e',1.6);
  }
  if(!art&&kind==='plain'&&r()<.3&&!winter){
   for(let i=0;i<10;i++){
    const a=r()*17-9,b=r()*7+12;
    line(c,[a-1,b-1,a,b,a+1.4,b-2.4],'#38682c95',.8);
    if(r()<.18)oval(c,a,b-2,1,1,'#f9e19c');
   }
  }
  c.restore();
 }
 for(const t of order){
  if(art){art.detail(t);continue}
  const p=project(t.x,t.y,t.z);
  if(t.kind==='plain'&&r()<.17&&!w.at(t.x,t.y)&&
     [[0,1],[1,0],[0,-1],[-1,0]].some(([a,b])=>w.tile(t.x+a,t.y+b)?.kind==='river')){
   const x=p.x+8,y=p.y+20;
   for(let i=0;i<12;i++)line(c,[x+i,y+r()*3,x+i+r()*4-2,y-3-r()*9],winter?'#9a784c':'#738533',1.3);
  }
  if(t.kind==='forest'){
   tree(c,p.x+r()*22-11,p.y+20,winter,r);
   if(r()>.7)tree(c,p.x+15,p.y+25,winter,r);
  }
  if(t.kind==='rock'){
   for(let j=0;j<3;j++){
    const x=p.x+r()*32-16,y=p.y+16+r()*10,h=12+r()*24;
    c.save();c.translate(x,y);c.scale((r()<.5?-1:1)*(.67+r()*.55),1);c.translate(-x,-y);
    area(c,[x-18,y-6,x-4,y-h,x+10,y-h*.6,x+17,y-4,x+3,y+4],'#515960');
    area(c,[x-18,y-6,x-4,y-h,x+2,y-h*.4,x-3,y+1],'#9b9c88');
    area(c,[x-12,y-h*.56,x-4,y-h,x+10,y-h*.6,x,y-h*.67],winter?'#f0f7fa':'#d0c8a5');c.restore();
   }
  }
 }
 art?.finish();
}

// Art size in world pixels. Backing textures retain triple the detail.
export const cottages=['headquarters','housing','hamlet','fishery','market','tavern','barracks','training-ground'] as const;
const widths=[101,52,58,86,80,80,87,90];
export function villageArt(scene:Phaser.Scene){
 for(const [source,prefix] of [['chief-sprites','man'],['support-sprites','support'],['hamlets','village8']]){
  const atlas=scene.textures.get(source).getSourceImage() as HTMLImageElement;
  const w=atlas.width/4,h=atlas.height/4;
  for(let i=0;i<16;i++){
   const size=source==='hamlets'?widths[i%8]*3:132;
   const tex=scene.textures.createCanvas(prefix+i,size,size)!;
   const c=tex.getContext();c.imageSmoothingQuality='high';
   c.drawImage(atlas,i%4*w+2,Math.floor(i/4)*h+2,w-4,h-4,0,0,size,size);
   tex.refresh();
  }
 }
 for(const kind of ['road','bridge','fence','farmland','winter-field']){
  const field=kind==='farmland'||kind==='winter-field';
  const tw=field?128:64,th=field?64:32;
  const tex=scene.textures.createCanvas('land-'+kind,tw*3,th*3)!;
  const c=tex.getContext();c.scale(3,3);c.translate(tw/2,0);
  c.save();c.transform(1,.5,-1,.5,0,0);
  const n=tw/2;
  if(field){
   const snow=kind==='winter-field';
   c.fillStyle=snow?'#ac9d83':'#956038';c.fillRect(0,0,n,n);
   for(let i=2;i<64;i+=5){
    c.fillStyle=snow?'#b8cad0':'#733c20';c.fillRect(i,2,3,60);
    c.fillStyle=snow?'#eff2ee':'#d6a34a';c.fillRect(i+1,2,2.5,60);
    for(let j=3;j<63;j+=3){
     c.fillStyle=snow?'#d5dfe3':'#f4d173';c.fillRect(i,j,3,1.6);
    }
   }
   c.fillStyle='#a58156';c.fillRect(0,30,64,3);c.fillRect(30,0,3,64);
  }else if(kind==='bridge'){
   c.fillStyle='#553920';c.fillRect(3,0,26,32);
   for(let i=0;i<32;i+=4){
    c.fillStyle='#aa7541';c.fillRect(3,i,26,3.5);
    c.fillStyle='#e0b572';c.fillRect(3,i,26,1);
   }
  }else if(kind==='road'){c.fillStyle='#dcbc81';c.fillRect(0,0,n,n);}
  c.restore();
  if(kind==='fence')for(let x=-13;x<=13;x+=13){
   const y=16+x*.5;
   line(c,[x-6,y-8,x+6,y+6],'#563222',4);line(c,[x+6,y-7,x-6,y+6],'#523422',4);
   line(c,[x-6,y-9,x+6,y+5],'#c89f71',1.5);line(c,[x+6,y-8,x-6,y+5],'#ca9c65',1.5);
  }
  if(kind==='bridge')for(const x of [4,28]){
   for(const y of [4,16,28])line(c,[x-y,(x+y)/2,x-y,(x+y)/2-6],'#523424',2.3);
   line(c,[x-4,(x+4)/2-5,x-28,(x+28)/2-5],'#936235',1.4);
  }
  tex.refresh();
 }
}
export function marshKey(kind:string,x:number,y:number,snow:boolean){
 if(kind==='farmland'&&snow)return 'land-winter-field';
 const idx=cottages.indexOf((kind==='housing'&&(x+y)%3===0?'hamlet':kind) as typeof cottages[number]);
 return idx<0?'land-'+kind:'village8'+(idx+(snow?8:0));
}
export function baseOffset(kind:string){
 return kind==='farmland'?48:['road','bridge','fence'].includes(kind)?32:kind==='housing'?29:39;
}
