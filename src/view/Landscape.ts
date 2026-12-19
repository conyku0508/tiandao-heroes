import type {Tile} from '../systems/world';

type Point = {x:number,y:number};
type Context = CanvasRenderingContext2D;

// Paint into the cached terrain only. A coordinate seed keeps save/load identical.
export function finishSurface(c:Context,t:Tile,points:Point[],tile:(x:number,y:number)=>Tile){
 let seed=Math.imul(1+t.x+64*t.y,0x9e3779b1);
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const [top,right,bottom,left]=points;
 if(t.kind==='plain'||t.kind==='hill'){
  const region=Math.sin(t.x*.62+t.y*.19)+Math.cos(t.y*.55-t.x*.21);
  c.fillStyle=region>0?'rgba(210,192,89,'+region*.115+')':'rgba(10,84,54,'+(-region)*.12+')';
  c.fill();
  const shade=c.createRadialGradient(top.x,top.y+15,1,top.x,top.y+15,32);
  shade.addColorStop(0,random()<.5?'#cabb6038':'#2a492a44');
  shade.addColorStop(1,'#907d4300');
  c.fillStyle=shade;c.fill();
  for(let i=0;i<18;i++){
   const x=Math.round(left.x+random()*64),y=Math.round(top.y+random()*36);
   c.fillStyle='#354d27a0';c.fillRect(x,y,4,2);c.fillRect(x+1,y-2,1,3);
   c.fillStyle=random()<.08?'#efd078':'#aaba62';c.fillRect(x+2,y-1,2,1);
  }
 }
 if(t.kind==='road'){
  // Follow the four projected corners so the stone courses run up slopes.
  const point=(u:number,v:number)=>({
   x:top.x+32*(u-v),
   y:(top.y*(1-u)+right.y*u)*(1-v)+(left.y*(1-u)+bottom.y*u)*v
  });
  for(let i=0;i<5;i++)for(let j=-1;j<5;j++){
   const u=i/5,v=(j+(i%2)*.5)/5;
   const a=point(u,v),b=point(u+.2,v),d=point(u,v+.2),e=point(u+.2,v+.2);
   c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineTo(e.x,e.y);c.lineTo(d.x,d.y);c.closePath();
   c.fillStyle=['#e3cf9a6b','#9076564a','#ffe9b952','#b89a6938'][Math.floor(random()*4)];c.fill();
   c.lineWidth=.8;c.strokeStyle='#75604288';c.stroke();
   c.beginPath();c.moveTo(d.x,d.y+.6);c.lineTo(a.x,a.y+.6);c.strokeStyle='#fff1c291';c.stroke();
  }
 }
 if(t.kind==='river'){
  for(let r=0;r<18;r++){
   const x=left.x+random()*64,y=top.y+random()*32;
   c.fillStyle=r%3===0?'#194c7e88':'#75d0de80';
   c.fillRect(x,y,random()*10+1,1);
   if(r%3===0)c.fillRect(x+3,y+1,5,1);
  }
  for(const [dx,dy,a,b] of [[1,0,1,2],[0,1,2,3],[-1,0,3,0],[0,-1,0,1]]){
   const other=tile(t.x+dx,t.y+dy);
   if(!other||other.kind==='river')continue;
   const from=points[a],to=points[b];
   const wash=c.createLinearGradient((from.x+to.x)/2,(from.y+to.y)/2,top.x,top.y+16);
   wash.addColorStop(0,'#5bdeb8b8');wash.addColorStop(1,'#62ddb700');
   c.fillStyle=wash;c.fill();
  }
  for(const [dx,dy,a,b] of [[1,0,1,2],[0,1,2,3],[-1,0,3,0],[0,-1,0,1]]){
   if(tile(t.x+dx,t.y+dy)?.kind==='river')continue;
   const from=points[a],to=points[b];
   for(const [w,color] of [[22,'#123f513d'],[13,'#0b344562'],[8,'#26392f']] as const){
    c.beginPath();c.moveTo(from.x,from.y);c.lineTo(to.x,to.y);c.lineWidth=w;c.strokeStyle=color;c.stroke();
   }
   for(let i=0;i<13;i++){
    const f=i/13,x=Math.round(from.x+(to.x-from.x)*f),y=Math.round(from.y+(to.y-from.y)*f);
    const h=1+Math.floor(random()*3);
    c.fillStyle='#343d39';c.fillRect(x-2,y-h,5,h+3);
    c.fillStyle=['#847761','#94957d','#656b58','#69733c'][Math.floor(random()*4)];c.fillRect(x-2,y-h,4,h+2);
    c.fillStyle='#c8bd90';c.fillRect(x-2,y-h,3,1);
    if(random()<.4){c.fillStyle='#b0f0ec99';c.fillRect(x-dx*6+dy*6,y-(dx+dy)*4,4,1);}
   }
  }
 }
}

// Hand-placed silhouettes rooted on inaccessible rock. Keep the roads and gates clear.
export const ridges=[
 [13,21,245],[16,22,205],[16,26,163],[14,28,228],
 [23,15,205],[28,15,240],[32,16,224],[36,15,165],
 [44,21,216],[46,24,264],[44,26,166],[46,29,187],
 [15,38,168],[16,41,180]
];

// Side of a one-level terrace, with walkable stair runs along crossing lanes.
export function terrace(c:Context,p:Point,stairs:boolean){
 c.save();
 c.translate(p.x,p.y);
 if(stairs){
  for(let i=0;i<8;i++){
   c.save();c.translate(-i*4,i*4);c.transform(1,.5,0,1,0,0);
   c.fillStyle='#665b48';c.fillRect(0,0,32,6);
   c.fillStyle='#c7b590';c.fillRect(0,0,32,4);
   c.fillStyle='#ead6ac';c.fillRect(0,0,32,1);c.restore();
  }
 }else{
  c.transform(1,.5,0,1,0,0);
  c.fillStyle='#393d30';c.fillRect(0,-2,32,18);
  for(let i=0;i<4;i++)for(let j=0;j<32;j+=8){
   const x=(j+i%2*4);
   for(const start of [x,x-32]){
    if(start+7<=0)continue;
    c.fillStyle=['#736e60','#918771','#595c50','#777867'][(i+j/8+p.x/32)%4];
    c.fillRect(Math.max(start,0),i*4,Math.min(7,32-start,start+7),3);
   }
  }
  c.fillStyle='#a49b81';c.fillRect(0,-2,32,3);
  c.fillStyle='#d0c29b';c.fillRect(0,-2,32,1);
  c.fillStyle='#24361973';c.fillRect(0,15,32,4);
 }
 c.restore();
}
