import type {World,Tile} from '../systems/world';

type C=CanvasRenderingContext2D;
type Project=(x:number,y:number,z?:number)=>{x:number;y:number};
type R=()=>number;
function seeded(seed:number){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function brush(c:C,x:number,y:number,w:number,h:number,col:string){
 c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
}
function stroke(c:C,col:string,size:number,...pts:number[]){
 c.strokeStyle=col;c.lineWidth=size;c.beginPath();c.moveTo(pts[0],pts[1]);
 for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
 c.stroke();
}
function wash(c:C,x:number,y:number,w:number,h:number,col:string){
 c.save();c.translate(x,y);c.scale(w,h);
 const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}

// A periodic value-noise sheet. The same points are sampled on either side of
// tile edges. Long, shallow wavelets have a much shorter vertical wavelength.
function paper(winter:boolean,water:boolean){
 const page=document.createElement('canvas');page.width=page.height=512;
 const ctx=page.getContext('2d')!,pic=ctx.createImageData(512,512);
 const r=seeded(520),field=Float32Array.from({length:512*512},()=>r()-.5);
 const at=(x:number,y:number)=>field[(x&511)+((y&511)<<9)];
 function noise(x:number,y:number,span:number){
  const a=Math.floor(x),b=Math.floor(y),i=x-a,j=y-b;
  const u=i*i*(3-2*i),v=j*j*(3-2*j);
  const get=(a:number,b:number)=>at(a&(span-1),b&(span-1));
  return (get(a,b)*(1-u)+get(a+1,b)*u)*(1-v)+(get(a,b+1)*(1-u)+get(a+1,b+1)*u)*v;
 }
 const base=water?(winter?[57,112,139]:[32,117,136]):winter?[218,228,230]:[133,160,78];
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  const a=noise(x/64,y/64,8),b=noise(x/16,y/16,32),f=noise(x/4,y/4,128);
  const ripple=noise(x/8,(y+4*b)/2,256);
  const l=water?a*26+b*12+ripple*23+at(x,y)*6:a*32+b*18+f*20+at(x,y)*22;
  const i=(x+y*512)*4;
  pic.data[i]=base[0]+l+(!winter&&!water?b*24:0);
  pic.data[i+1]=base[1]+l;
  pic.data[i+2]=base[2]+l*.8;pic.data[i+3]=255;
 }
 ctx.putImageData(pic,0,0);
 for(let i=0;i<(water?1150:4600);i++){
  const x=r()*512,y=r()*512;
  if(water){
   const w=1+r()**3*14;
   stroke(ctx,r()<.25?'#0934525a':r()<.08?'#e9ffffc9':'#aee8dd69',.5+r()*.8,x,y,x+w*.48,y-.6,x+w,y);
  }else{
   stroke(ctx,r()<.45?'#203c363d':'#ffffbd50',1,x,y,x+1.3,y-r()*3);
  }
 }
 return page;
}

// Small, reusable hand-drawn motifs keep the number of canvas operations
// independent of forest density. Each stamp is anchored at the trunk or base.
function stamp(draw:(c:C)=>void){
 const el=document.createElement('canvas');el.width=96;el.height=100;
 const ctx=el.getContext('2d')!;ctx.translate(48,84);draw(ctx);return el;
}
function boulder(c:C,r:R,snow:boolean){
 wash(c,3,1,23,7,'#18302caa');
 const w=12+r()*7,h=8+r()*17,shear=(r()-.5)*13;
 const shades=['#323f40','#50574d','#726e5a','#a09576','#c1b798'];
 // Irregular ledges in the sunlit left face, with cool, broken seams.
 for(let i=0;i<6;i++){
  const a=-w+i*w*.32,b=a+w*(.18+r()*.34),top=-h*(1-Math.abs(a/w)*.58)*(.68+r()*.47);
  const y=r()*3;
  c.beginPath();c.moveTo(a-3,y);c.lineTo(a+shear,top+2);c.lineTo(b+shear,top);
  c.lineTo(b+3,y-1);c.lineTo(a+2,y+1);c.closePath();
  c.fillStyle=shades[1+Math.floor(r()*2)];c.fill();
  stroke(c,shades[0],1.3,b+shear,top,b,top*.43,b+3,y-1);
  stroke(c,shades[3],2,a+shear,top+3,a+1,top*.3);
  stroke(c,snow?'#eaf4f6':shades[4],snow?3:1.4,a+shear,top+2,b+shear,top);
  for(let j=0;j<14;j++){
   const t=r(),x=a+shear*t+r()*(b-a);
   stroke(c,r()<.5?'#221b1c55':'#fff3d344',.8,x,top*t,x+2,top*t-.5);
  }
 }
}
function tree(c:C,r:R,winter:boolean,pine:boolean){
 const lean=(r()-.5)*15,h=36+r()*22;
 wash(c,6,0,25,8,'#132d29bf');
 stroke(c,'#34291e',4,0,0,lean*.5,-h*.48,lean,-h);
 stroke(c,'#ba945f',1,-1,-1,lean*.5-1,-h*.48,lean,-h);
 const palette=winter?['#273f44','#3d5b5c','#7e989e','#c7d7df','#fffefa']:
  pine?['#122f2b','#16453a','#326044','#5e8248','#97ab57']:
  r()<.5?['#253c26','#385722','#668029','#97a63a','#d0ce67']:['#193c31','#31582c','#558034','#82a541','#bace5f'];
 for(let i=0;i<15;i++){
  const k=i/15,y=-h*(.31+.69*k),x=lean*(-y/h);
  const size=pine?1-.79*k:.53+Math.sin(k*3)*.53;
  const reach=(i%2?-1:1)*size*(6+r()*13),tip=y-r()*6;
  stroke(c,'#392e23',1.7,x,y+7,x+reach*.68,y+3,x+reach,tip);
  stroke(c,'#937b4c',.7,x,y+6,x+reach*.68,y+2,x+reach,tip);
  if(!pine&&winter&&i%3!==0){
   stroke(c,'#604d39',.9,x+reach*.65,y+3,x+reach*.54,tip-3,x+reach*.78,tip-7);continue;
  }
  for(let j=0;j<42;j++){
   const dx=(r()-.5)*19*size,dy=(r()-.5)*size*(pine?6:14);
   const u=x+reach*.75+dx,v=tip+dy+(pine?Math.abs(dx)*.35:0);
   brush(c,u,v,2.5*size+1,1.6*size+.7,palette[0]);
   brush(c,u-.4,v-1.3,2.2*size+.7,1.4*size+.4,palette[r()<.52?1:2]);
   if(r()>.25)stroke(c,palette[r()<.7?3:4],1,u-2,v-1.6,u,v-2.5,u+1,v-2);
  }
 }
}
function reeds(c:C,r:R,winter:boolean){
 wash(c,1,0,18,4,'#1e3728b5');
 for(let i=0;i<36;i++){
  const x=r()*21-11,y=r()*4-2,a=x*.3+r()*6-3,h=3+r()*13;
  stroke(c,winter?'#977b4b':r()<.5?'#3b5e29':'#8a912c',1,x,y,x+a*.3,y-h*.67,x+a,y-h);
  stroke(c,winter?'#fbf1cd':'#d4cf65',.65,x+a*.3,y-h*.67,x+a,y-h);
  if(i%6===0)stroke(c,'#ad632d',1.6,x+a,y-h,x+a+.5,y-h-3);
 }
}

// Stone paving below the hall, descending from the actual terrace to the lane.
function landing(c:C,winter:boolean){
 const r=seeded(930);
 c.save();c.transform(1,.5,-1,.5,0,16);
 for(let y=-30;y<30;y+=6)for(let x=-30;x<30;x+=10){
  c.fillStyle=winter?'#919fa4':'#655c4e';c.fillRect(x,y,10,6);
  c.fillStyle=winter?(r()<.5?'#c3ced2':'#dbe1df'):(r()<.5?'#b6a88b':'#a19376');
  c.fillRect(x+.45,y+.45,9.2,5.2);
 }
 c.restore();
 for(let i=10;i>=0;i--){
  const x=-19-i*3,y=33+i*3.1;
  stroke(c,'#473d36',4.5,x-11,y-4,x+11,y+7);
  stroke(c,'#a99a82',2.6,x-11,y-5,x+11,y+6);
  stroke(c,winter?'#f6ffff':'#e6d6b5',1.2,x-11,y-6,x+11,y+5);
 }
 for(const i of [-1,1]){
  const x=i*12,y=i*6;
  stroke(c,'#4a4133',5,x-20,y+34,x-51,y+65);
  stroke(c,'#b7aa93',4,x-20,y+32,x-51,y+63);
  stroke(c,winter?'#fafbfd':'#e4d7ac',1,x-20,y+30,x-51,y+61);
  for(const d of [0,15,30]){
   stroke(c,'#645649',5,x-20-d,y+34+d,x-20-d,y+24+d);
   stroke(c,'#b5a78f',3,x-21-d,y+34+d,x-21-d,y+24+d);
   brush(c,x-20-d,y+24+d,3,1.8,winter?'#fffefa':'#ebdabc');
  }
 }
}
function pennant(c:C,x:number,y:number){
 wash(c,x+4,y,10,3,'#2a2419a8');
 stroke(c,'#44261b',2.7,x,y,x,y-34);
 stroke(c,'#c79a61',.9,x-.5,y,x-.5,y-34);
 brush(c,x,y-35,1.8,2.8,'#ffce56');
 c.save();c.translate(x,y-32);
 c.fillStyle='#a52316';c.strokeStyle='#581c16';c.lineWidth=1;
 c.beginPath();c.moveTo(1,0);c.bezierCurveTo(8,-3,11,4,20,0);
 c.lineTo(14,6);c.lineTo(18,10);c.bezierCurveTo(10,13,8,7,1,11);c.closePath();c.fill();c.stroke();
 stroke(c,'#f4ab39',1,2,1,6,1,12,3,16,3);
 stroke(c,'#ffe193',1,4,5,7,3,10,6,7,8,4,5);
 c.restore();
}

// Keep only small seasonal sheets across clearing, load and date changes.
// Never retain the gameplay state or the full ground canvas in this cache.
const seasons=new Map<boolean,ReturnType<typeof makeSheets>>();
function makeSheets(winter:boolean){
 const atlas=(count:number,draw:(c:C,r:R,i:number)=>void)=>Array.from({length:count},(_,i)=>stamp(g=>draw(g,seeded(87151+i*713),i)));
 const trees=atlas(12,(g,r,i)=>tree(g,r,winter,i%2===0));
 const stones=atlas(8,(g,r)=>boulder(g,r,winter));
 const rushes=atlas(6,(g,r)=>reeds(g,r,winter));
 const shores=atlas(16,(c,r,i)=>{
   const front=i>=8,side=i%8>=4?1:-1;
   const a=front?-1:1,v=front?32:0;
   c.translate(0,-48);
   // Overlapping bands merge around bends, with north-bank reflections.
   c.save();
   c.beginPath();c.moveTo(0,0);c.lineTo(32,16);c.lineTo(0,32);c.lineTo(-32,16);c.closePath();c.clip();
   for(let i=0;i<10;i++){
    const u=i*3.4,x=u*side,y=v+a*u*.5;
    wash(c,x,y+a*6,22,11,winter?'#a3dbda28':'#77eacb24');
    if(!front)wash(c,x,y+3,14,7,'#1e43393a');
   }
   c.restore();
   for(let i=0;i<31;i++){
    const u=i*1.04,x=u*side,y=v+a*u*.5+Math.sin(u*.37)*1.3;
    const k=r()*4+1;
    brush(c,x,y+a*1.4,k+1,2.2,'#4c5946');
    brush(c,x,y,k,2.3,winter?'#939d9e':'#b19160');
    brush(c,x,y-a*1.3,k,1.8,winter?'#e9eff0':'#838b42');
    if(r()<.6)stroke(c,'#f7eed3ab',.85,x-2,y+a*4,x+1+r()*4,y+a*4);
   }
 });
 return {trees,stones,rushes,shores,grass:paper(winter,false),lake:paper(winter,true)};
}

export function liangshan(c:C,w:World,project:Project,winter:boolean){
 if(!seasons.has(winter))seasons.set(winter,makeSheets(winter));
 const sheets=seasons.get(winter)!;
 const {trees,stones,rushes,shores}=sheets;
 const grass=c.createPattern(sheets.grass,'repeat')!,lake=c.createPattern(sheets.lake,'repeat')!;
 const place=(set:HTMLCanvasElement[],r:R,x:number,y:number,s:number)=>{
  c.drawImage(set[Math.floor(r()*set.length)],x-48*s,y-84*s,96*s,100*s);
 };
 function surface(t:Tile){
  if(t.kind==='river'||t.kind==='road')return;
  const col=t.z?(winter?'#4b637c22':'#a9752933'):'';
  if(col){c.fillStyle=col;c.fill()}
 }
 function verge(t:Tile,r:R,side:number,front:boolean,drop:number){
  const a=front?-1:1,v=front?32:0;
  if(t.kind==='river'){
   const variant=(front?8:0)+(side>0?4:0)+Math.floor(r()*4);
   c.drawImage(shores[variant],-48,-36);
   const u=4+r()*24,x=u*side,y=v+a*u*.5;
   if(r()<.56)place(stones,r,x,y+a*3,.14+r()*.27);
   if(r()<.48)place(rushes,r,x,y,.5+r()*.64);
   if(!winter&&r()<.22){
    for(let i=0;i<11;i++){
     const q=x+r()*20-10,b=y+a*(5+r()*10);
     brush(c,q,b,2.8,1.4,'#285944');brush(c,q,b-.8,2.5,1.1,r()<.5?'#94ad48':'#748e3f');
     if(i===0)brush(c,q,b-2,1.8,1.3,'#ffbcc2');
    }
   }
  }else if(t.kind==='road'){
   for(let i=0;i<23;i++){
    const u=r()*32,x=u*side,y=v+a*u*.5+r()*4-2;
    brush(c,x,y,r()*3+.6,.5+r(),winter?'#e6ebea':r()<.6?'#969141':'#c4a167');
   }
  }
  if(front&&drop>0){
   for(let j=0;j<drop;j++){
    for(let i=0;i<4;i++){
     const u=4+i*8;
     place(stones,r,u*side,32-u*.5+16*(j+1),.52+r()*.45);
    }
   }
   for(let i=0;i<26;i++){
    const u=r()*32,x=u*side,y=32-u*.5;
    brush(c,x,y+1,2+r()*3,r()*3+1,winter?'#b4c5ce':'#647631');
    brush(c,x,y-1,2+r()*3,r()*2+1,winter?'#eff6fc':'#a1ab56');
   }
  }
 }
 function detail(t:Tile){
  const {x,y,z,kind}=t,p=project(x,y,z);
  const r=seeded((x+64*y+1)*7823);
  c.save();c.translate(p.x,p.y);
  for(const [dx,dy,s] of [[1,0,1],[0,1,-1],[0,-1,1],[-1,0,-1]]){
   const n=w.tile(x+dx,y+dy);
   if(!n||n.x!==x+dx)continue;
   if(n.kind!==kind||z>n.z)verge(t,r,s,dx+dy===1,z-n.z);
  }
  if(kind==='forest'){
   wash(c,0,16,41,22,'#162d26ab');
   place(trees,r,r()*16-11,15,.7+r()*.42);
   place(trees,r,r()<.5?-15:15,21,.44+r()*.27);
  }else if(kind==='rock'){
   for(let i=0;i<4;i++)place(stones,r,r()*28-14,10+i*4,.7+r()*.72);
  }else if(kind==='hill'){
   if(r()<.69)place(stones,r,r()*21-10,18,.27+r()*.59);
   if(r()<.31)place(trees,r,r()*16-8,21,.47+r()*.31);
  }else if(kind==='plain'){
   if(r()<.39){
    const u=r()*27-13,b=13+r()*8;
    for(let i=0;i<18;i++){
     const q=u+r()*14-7,h=b+r()*5;
     stroke(c,winter?'#988f754f':'#425b28aa',.9,q,h,q+r()*3-1,h-r()*4);
     if(i%5===0)brush(c,q,h-2,1,.8,winter?'#fffefa':r()<.5?'#ffe49b':'#ebeee2');
    }
   }
  }else if(kind==='road'){
   for(let i=0;i<28;i++){
    const u=r()*32,v=r()*32;
    brush(c,u-v,(u+v)/2,.5+r()*2,.65,r()<.5?'#82623470':'#fff3bd9a');
   }
  }
  c.restore();
 }
 function finish(){
  // Check the terrain instead of assuming the saved campaign uses v11 height data.
  if(w.tile(31,26).z===1&&w.tile(31,28).z===0){
   const p=project(31.5,26.5,1);
   c.save();c.translate(p.x,p.y);landing(c,winter);c.restore();
  }
  for(const [x,y] of [[30,31],[30,35],[23,29],[26,29]]){
   const t=w.tile(x,y);
   if(t.kind!=='road')continue;
   const p=project(x,y,t.z);
   pennant(c,p.x+(x===30?13:-13),p.y+21);
  }
 }
 return {grass,lake,surface,detail,finish};
}
