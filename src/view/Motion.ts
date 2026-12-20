import {perform} from './Performance';
import {ready,loadFigures,hasFigure} from './FullFigure';
import {headwear,outfit,implement,animal,costume} from './Insignia';
import type {Beast} from '../systems/duties';
import type {Activity} from '../systems/activity';

// One reusable high-resolution surface per actor, independent of the length
// of a campaign, number of jobs or map size. Feet are anchored at (32,52).
const ink='#301f23',brass='#ffc960',skin='#f2ad73',steel='#d2edf1';
export class Motion {
 private stamps:string[]=[];
 draw(scene:Phaser.Scene,id:number,base:string,job:Activity|'clinic',frame:number,left:boolean,name:string,kind:Beast='狼'){
  const ratio=hasFigure(name)?4:2;
  const illustrated=ratio===4&&ready(scene,name);
  if(ratio===4&&!illustrated)void loadFigures(scene,[name]);
  const key=(ratio===4?'figure-':'actor-')+id,stamp=name+kind+base+job+frame+String(left)+illustrated;
  if(this.stamps[id]===stamp)return key;
  const tex=scene.textures.exists(key)?scene.textures.get(key) as Phaser.Textures.CanvasTexture:scene.textures.createCanvas(key,104*ratio,60*ratio)!;
  const c=tex.getContext();
  c.clearRect(0,0,104*ratio,60*ratio);c.save();c.scale(ratio,ratio);c.translate(32,52);
  if(left)c.scale(-1,1);
  if(illustrated){
   perform(scene,c,name,job,frame,kind);
   c.restore();tex.refresh();this.stamps[id]=stamp;return key;
  }
  const image=scene.textures.get(base).getSourceImage() as HTMLCanvasElement;
  const d=costume(name),coat=d.coat;
  const a=frame*Math.PI/6,s=Math.sin(a),v=Math.cos(a),hit=(1-v)*.5;
  const walk=job==='walk',idle=job==='idle',dig=job==='farm'||job==='clear',strike=job==='build'||job==='forge';
  const bow=job==='hunt',slash=job==='fight'||job==='train';
  c.lineCap='round';c.lineJoin='round';
  function line(color:string,w:number,x:number,y:number,...points:number[]){
   c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);
   for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
   c.stroke();
  }
  function oval(x:number,y:number,w:number,h:number,color:string,border=ink){
   c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill();
   c.strokeStyle=border;c.lineWidth=1;c.stroke();
  }
  const shaft=(x:number,y:number,u:number,w:number)=>{
   line(ink,3,x,y,u,w);line('#d3924a',1.4,x,y,u,w);
  };
  const bob=walk?-2*Math.abs(v):dig||strike||slash?hit*3:-1.5*hit;
  const lean=dig||strike||slash?hit*4:walk?2:s*.8;
  oval(0,-1,14,3,'#21191b66','#0000');
  for(const side of [-1,1]){
   const foot=side*(4+s*(walk?7:idle?.9:1)),lift=Math.max(0,side*v)*(walk?5:idle?2:1);
   const knee=side*4+lift;
   line(ink,5,side*3,-12+bob,knee,-7-lift,foot,-3-lift,foot+2,-2-lift);
   line('#84614b',3,side*3,-12+bob,knee,-7-lift,foot,-4-lift);
   line('#b38652',1,foot-2,-5-lift,foot+1,-5-lift);
   line(steel,.65,foot-1,-2-lift,foot+4,-2-lift);
  }
  // Retain each officer's original head, shoulders and embroidered tunic.
  c.save();c.translate(lean,bob);
  c.save();c.scale(.96,1.24);outfit(c,d);c.restore();
  // Keep the chin at the collar while reducing the portrait and its headdress together.
  c.translate(0,-28);c.scale(.72,.69);c.translate(0,23);
  const w=37*image.width/image.height;
  c.drawImage(image,0,0,image.width,image.height*.55,-w/2,-43,w,20.35);
  headwear(c,d);c.restore();
  function arm(side:number,x:number,y:number){
   const sx=lean+side*6,sy=bob-24,ex=(sx+x)*.5+side*2,ey=(sy+y)*.5+2;
   line(ink,6,sx,sy,ex,ey,x,y);line(coat,4.6,sx,sy,ex,ey,x,y);
   // A hanging fold joins the elbow to a narrow embroidered cuff.
   c.beginPath();c.moveTo(sx,sy);c.lineTo(ex+side*3,ey+3);
   c.lineTo(x+side*2,y+2);c.lineTo(x,y-2);c.closePath();
   c.lineWidth=1;c.strokeStyle=ink;c.stroke();c.fillStyle=coat;c.fill();
   line(ink,7.4,sx,sy,ex,ey);line(coat,6.2,sx,sy,ex,ey);
   if(d.role==='武將'||/盔|纓/.test(d.hat)){
    oval(sx,sy,4,2.6,'#494651');line(brass,1,sx-3,sy+1,sx+3,sy+1);
   }
   line('#ffffff55',1.3,sx-1,sy-1,ex-1,ey-1);
   line('#1f131855',1,sx+1,sy+1,ex+1,ey+1);
   line(brass,1.5,ex-1,ey,ex+1,ey);
   oval(x,y,1.8,1.7,skin);
  }
  let x=10+lean,y=-12+bob;
  if(walk||idle){x+=s*(walk?8:2);y-=Math.abs(s)*3;if(idle)y-=1;}
  if(strike||dig||slash){
   x=11+8*hit;y=-25+14*hit;
   const angle=-1.94+hit*(slash?2.28:2.5);
   const u=x+13*Math.cos(angle),z=y+13*Math.sin(angle);
   if(job==='forge'){
    line(ink,6,23,-3,35,-3);line('#56576b',5,29,-3,29,-9);
    line(ink,5,20,-8,38,-8);line('#ff9040',2,23,-10,36,-10);
   }else if(job==='build'){
    for(let j=0;j<2;j++)shaft(19+j*3,-2-j*3,37+j*3,-2-j*3);
   }else if(dig){
    for(let j=0;j<4;j++){
     oval(20+j*5,-2,4,2,'#8e5a36');
     if(job==='farm')line('#d8ec67',1.6,18+j*5,-6,20+j*5,-3,21+j*5,-7);
    }
   }
   c.save();c.translate(x,y);c.rotate(angle);shaft(-6,0,13,0);
   if(slash){
    line(ink,5,4,0,20,0,24,-2);line(steel,3,4,0,20,0,24,-2);line(brass,2,4,-4,4,4);
   }else{
    line(ink,6,13,-4,13,4);line(dig?steel:'#b9a19a',4,13,-4,13,4);
    line('#fff1cc',1,12,-4,12,3);
   }
   c.restore();
   if(hit>.72)for(let j=0;j<5;j++){
    const dx=j*3-5;line(dig?'#795432':'#fff5a0',1.8,u+dx,z-4-j%3,u+dx*1.6,z-7-j%3*3);
   }
  }else if(job==='fish'){
   // A shore crew can stand on either bank. Lift the catch into a tub
   // at their feet instead of casting the line onto an adjacent road.
   x=11+3*s;y=-15-6*hit;
   const u=27+4*s,z=-8-13*hit;
   shaft(x-4,y-1,u,z);
   for(const dx of [-6,-3,0,3,6])line('#624634',1,u+dx,z,u+dx*.5,z+5);
   oval(u,z,7,2,'#5e999c','#493324');
   line('#704424',7,18,-4,32,-4);
   for(let i=0;i<6;i++)line('#d29a60',1,18+i*3,-6,19+i*2.6,-1);
   oval(25,-8,10,3,'#479eba','#6d4223');
   oval(u,z-2,4,2,steel);line(steel,2,u+4,z-2,u+6,z-4);
   oval(u-2,z-2,.5,.5,ink);
   if(hit>.45)for(let j=0;j<3;j++)line('#d6fdff',1,u-4+j*4,z+4+j,u-4+j*4,z+6+j);
  }else if(bow){
   x=17;y=-17;
   line(ink,3,17,-27,21,-22,22,-17,21,-12,17,-7);
   line(brass,1.7,17,-27,21,-22,22,-17,21,-12,17,-7);
   const draw=frame<6?16-frame*2:18;
   line(steel,.9,17,-27,draw,y,17,-7);
   const arrow=frame<6?draw:17+(frame-6)*5;
   line('#ffedb8',1.6,arrow,y,arrow+18,y,arrow+15,y-2);
  }else if(job==='drink'){
   x=12-hit*8;y=-12-hit*11;
   oval(20,-6,5,6,'#a75231');line(ink,3,18,-12,22,-12);line(brass,2,18,-6,22,-6);
   oval(x,y-3,4,3,steel);line(ink,1.5,x-4,y-5,x+4,y-5);
  }else if(job==='trade'){
   x+=hit*6;y-=hit*6;
   for(let i=0;i<3;i++)oval(19+i*4,-3,3,3,'#ec833c');
   line('#77422d',4,15,-2,31,-2);
   oval(x+3,y-5-12*Math.abs(s),3.6,3.6,brass);oval(x+3,y-5-12*Math.abs(s),.8,.8,ink);
  }else if(job==='write'){
   x=12+3*s;
   line(ink,9,7,-7,24,-7);line('#f9e8b6',7,7,-7,24,-7);
   line(ink,1.6,x+2,-21,x,-7);line(ink,1,11,-7,14,-7);
  }
  if(job==='fight'||bow){
   c.save();c.translate((bow?50:38)+4*s,-7-2*Math.abs(v));
   animal(c,kind,s);c.restore();
  }
  arm(1,x,y);
  arm(-1,bow?frame<6?14-frame*2:12:dig||strike||slash?x-6:-10+lean-s*(walk?8:2),bow?-17:dig||strike||slash?y+3:(idle?-13:-12)+bob-2*Math.abs(s));
  if(idle||walk){
   implement(c,d.gear,x,y);
   if(d.gear.startsWith('雙')){
    c.save();c.scale(-1,1);implement(c,d.gear,10-lean+s*(walk?8:2),(idle?-13:-12)+bob-2*Math.abs(s));c.restore();
   }
  }
  c.restore();tex.refresh();this.stamps[id]=stamp;
  return key;
 }
}
