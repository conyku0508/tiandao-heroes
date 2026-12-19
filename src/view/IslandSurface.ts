import type {Tile} from '../systems/world';
import {SIZE} from '../data/rules';

type Point={x:number,y:number};
type Ctx=CanvasRenderingContext2D;
function sampler(seed:number){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}

// Blend periodic layers in screen space, independent of field boundaries.
export function islandTexture(ctx:Ctx,water:boolean){
 const rand=sampler(water?771:345);
 const tile=document.createElement('canvas');
 tile.width=768;tile.height=512;
 const c=tile.getContext('2d')!;
 c.fillStyle=water?'#196786':'#7c984d';c.fillRect(0,0,768,512);
 c.save();
 // Stretch the ripple field along the surface without stretching the glints.
 if(water)c.scale(1,.5);
 const height=water?1024:512;
 for(const size of [115,48,18,7]){
  for(let i=0;i<480000/(size*size);i++){
   const x=rand()*768,y=rand()*height;
   const shade=water?(rand()<.5?'#08376436':'#45cfc926'):(rand()<.5?'#204d322e':'#d1be632e');
   for(const dx of [0,x<size?768:-768])for(const dy of [0,y<size?height:-height]){
    if(x+dx+size<0||x+dx-size>768||y+dy+size<0||y+dy-size>height)continue;
    const g=c.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,size);
    g.addColorStop(0,shade);g.addColorStop(1,shade.slice(0,7)+'00');
    c.fillStyle=g;c.fillRect(x+dx-size,y+dy-size,2*size,2*size);
   }
  }
 }
 c.restore();
 for(let i=0;i<(water?2650:20500);i++){
  const x=Math.floor(rand()*768),y=Math.floor(rand()*512);
  if(water){
   const length=Math.ceil(rand()*10);
   c.fillStyle=rand()<.3?'#0b415c85':'#8be1d763';c.fillRect(x,y,length,1);
   if(rand()>.8){c.fillStyle='#c1f4e7b0';c.fillRect(x+length,y-1,3,1);}
  }else{
   c.fillStyle='#264e2529';c.fillRect(x,y,3,1);
   c.fillStyle=rand()<.8?'#dbe7773a':'#36552b55';c.fillRect(x+1,y-1,2,1);
  }
 }
 // Gather short blades and blossoms into sparse clusters, away from any grid.
 if(!water)for(let i=0;i<175;i++){
  const x=rand()*742+13,y=rand()*490+11;
  for(let j=0;j<8;j++){
   const a=Math.round(x+(rand()-.5)*20),b=Math.round(y+(rand()-.5)*10);
   c.fillStyle='#34562770';c.fillRect(a-1,b,4,1);c.fillRect(a,b-2,1,2);
   c.fillStyle='#b4bf5fbd';c.fillRect(a+1,b-2,1,2);
   if(i%6===0){c.fillStyle=i%12?'#fae8a2':'#e5b75c';c.fillRect(a,b-3,2,1);}
  }
 }
 return ctx.createPattern(tile,'repeat')!;
}

// Trace every shore once, including islands and coves. Round the joins at
// tile vertices while leaving the logical tile centres on their own side.
export function drawLake(c:Ctx,tiles:Tile[],water:CanvasPattern,project:(x:number,y:number)=>Point){
 const edges=new Map<number,number[]>();
 const id=(x:number,y:number)=>y*(SIZE+1)+x;
 const point=(key:number)=>project(key%(SIZE+1),Math.floor(key/(SIZE+1)));
 for(const t of tiles){
  if(t.kind!=='river')continue;
  const {x,y}=t;
  const corners=[id(x,y),id(x+1,y),id(x+1,y+1),id(x,y+1)];
  [[0,-1],[1,0],[0,1],[-1,0]].forEach(([dx,dy],i)=>{
   const a=x+dx,b=y+dy;
   if(a>=0&&a<SIZE&&b>=0&&b<SIZE&&tiles[b*SIZE+a].kind==='river')return;
   const key=corners[i];
   edges.set(key,[...(edges.get(key)??[]),corners[(i+1)%4]]);
  });
 }
 const path=new Path2D(),shore:Point[]=[];
 const mid=(a:Point,b:Point)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
 while(edges.size){
  const start=edges.keys().next().value!;
  let cursor=start;
  const loop:Point[]=[];
  do{
   loop.push(point(cursor));
   const next=edges.get(cursor)!;
   const end=next.pop()!;
   if(!next.length)edges.delete(cursor);
   cursor=end;
  }while(cursor!==start);
  let from=mid(loop[loop.length-1],loop[0]);
  path.moveTo(from.x,from.y);
  for(let i=0;i<loop.length;i++){
   const p=loop[i],to=mid(p,loop[(i+1)%loop.length]);
   path.quadraticCurveTo(p.x,p.y,to.x,to.y);
   for(let k=0;k<12;k++){
    const f=k/12,g=1-f;
    shore.push({x:g*g*from.x+2*f*g*p.x+f*f*to.x,y:g*g*from.y+2*f*g*p.y+f*f*to.y});
   }
   from=to;
  }
  path.closePath();
 }
 c.save();
 c.fillStyle=water;c.fill(path,'evenodd');
 c.save();c.clip(path,'evenodd');
 for(const [w,color] of [[55,'#38c7ba26'],[32,'#59d6bd47'],[16,'#96e0c174'],[9,'#e6ffd0aa']] as const){
  c.lineWidth=w;c.strokeStyle=color;c.stroke(path);
 }
 c.restore();
 const rand=sampler(931);
 for(const p of shore){
  const x=Math.round(p.x+rand()*4-2),y=Math.round(p.y+rand()*5-2),w=2+Math.floor(rand()*6),h=1+Math.floor(rand()*4);
  c.fillStyle='#263f38';c.fillRect(x-2,y-h,w+1,h+2);
  c.fillStyle=rand()<.4?'#78864a':'#998868';c.fillRect(x-2,y-h,w,h);
  c.fillStyle='#d0c18c';c.fillRect(x-2,y-h,w-1,1);
  if(rand()<.13){
   for(let j=0;j<6;j++){
    c.fillStyle=j%2?'#a0b951':'#3c6429';
    c.fillRect(x+j-2,y,1,-2-Math.floor(rand()*7));
   }
  }
 }
 c.restore();
}

// Soft rubble and trampled verges mask the straight base of the mountain sprites.
export function terrainShadow(c:Ctx,p:Point,rock:boolean){
 c.save();
 c.translate(p.x,p.y+18);
 c.scale(1,.53);
 const r=rock?59:36;
 const shade=c.createRadialGradient(0,0,0,0,0,r);
 shade.addColorStop(0,rock?'#29361aed':'#90694190');
 shade.addColorStop(1,rock?'#29361a00':'#90694100');
 c.fillStyle=shade;c.fillRect(-r,-r,2*r,2*r);
 c.restore();
}

// Let the turf overhang the soil and break up the long diagonal at the foot
// of each terrace. Sample in world coordinates so adjoining runs match.
export function turfBank(c:Ctx,p:Point){
 const rand=sampler(p.x*31+p.y);
 c.save();
 c.translate(p.x,p.y);c.transform(1,.5,0,1,0,0);
 for(let i=0;i<32;i++){
  const x=p.x+i;
  const h=Math.round(3*Math.sin(x*.043)+2*Math.sin(x*.12)+rand()*2);
  const depth=Math.round(7+4*Math.cos(x*.087)+3*Math.cos(x*.27)+rand()*2);
  c.fillStyle='#37441a4d';c.fillRect(i,h+1,1,depth+4);
  c.fillStyle='#51472996';c.fillRect(i,h,1,depth);
  c.fillStyle=rand()>.3?'#809144':'#a0a853';c.fillRect(i,h-2,1,3);
  c.fillStyle='#d7cd7470';c.fillRect(i,h-2,1,1);
  if(rand()<.2){
   c.fillStyle='#a2b358';c.fillRect(i,h-3,1,-rand()*4);
  }
  if(rand()<.25){
   const y=h+depth-1,w=Math.floor(rand()*5)+2;
   c.fillStyle='#364328a8';c.fillRect(i-1,y,w,4);
   c.fillStyle=rand()<.5?'#7f805b':'#88754e';c.fillRect(i,y,w-1,3);
   c.fillStyle='#bcad7e';c.fillRect(i,y,w-1,1);
  }
 }
 c.restore();
}
