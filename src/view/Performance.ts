import {drawFigure} from './FullFigure';
import type {Activity} from '../systems/activity';
import type {Beast} from '../systems/duties';

export type Pose=Activity|'duel'|'shoot'|'magic'|'heal'|'fire'|'rock';
const props:Partial<Record<Pose,number>>={build:0,farm:1,forge:2,fish:3,write:4,trade:5,drink:6,train:7,clear:13};
export function perform(scene:Phaser.Scene,c:CanvasRenderingContext2D,name:string,job:Pose,frame:number,kind:Beast='虎'){
 const angle=frame*Math.PI/6,s=Math.sin(angle),v=Math.cos(angle),hit=(1-v)/2;
 if(job==='idle'||job==='walk')return drawFigure(scene,c,name,job==='walk',s,v);
 const sheet=scene.textures.get('implements').getSourceImage() as HTMLImageElement;
 const w=sheet.width/4,h=sheet.height/4;
 function prop(id:number,x:number,y:number,size:number){
  c.drawImage(sheet,id%4*w,Math.floor(id/4)*h,w,h,x-size/2,y-size,size,size);
 }
 function line(color:string,width:number,...xy:number[]){
  c.beginPath();c.strokeStyle=color;c.lineWidth=width;
  for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
  c.stroke();
 }
 const melee=['train','fight','duel'].includes(job),chop=['build','forge','farm','clear'].includes(job);
 c.save();c.lineCap='round';c.lineJoin='round';
 const lunge=melee?hit*11:0;
 if(job==='boat'){
  c.beginPath();c.rect(-30,-56,60,40);c.clip();
 }
 c.translate(lunge,job==='boat'?-11+1.3*s:0);
 if(job==='boat')c.scale(.76,.76);
 c.rotate(chop?.22*hit:melee?.19*hit-.07:job==='drink'?-.12*hit:s*.045);
 drawFigure(scene,c,name,false,s,v);
 c.restore();
 const target=props[job];
 if(target!==undefined)prop(target,34,3,job==='drink'?17:job==='train'?36:26);
 if(job==='hunt'||job==='fight')prop(({虎:8,狼:9,熊:10})[kind],50+4*hit,2,34);
 c.save();c.lineCap='round';
 if(chop){
  const dig=job==='farm'||job==='clear';
  c.save();c.translate(10+5*hit,-24+7*hit);c.rotate(-1.25+1.55*hit);
  const d=dig?23:19;
  line('#3c2015',3,-4,0,d,0);line('#e7aa58',1.5,-4,0,d,0);
  line('#f3cb83',.45,2,-.5,d,-.5);
  for(let j=-3;j<2;j++)line('#5f351c',.7,j,-1,j+.6,1);
  c.translate(d,0);
  c.beginPath();c.moveTo(-2,-4);c.lineTo(2,-4);c.lineTo(1.6,1);
  c.lineTo(dig?4:2,dig?8:4);c.lineTo(dig?-4:-2,dig?8:4);c.lineTo(-1.6,1);c.closePath();
  const metal=c.createLinearGradient(-2,0,2,0);
  metal.addColorStop(0,'#354157');metal.addColorStop(.38,'#eae4cd');metal.addColorStop(.56,'#87949e');metal.addColorStop(1,'#42464c');
  c.fillStyle=metal;c.fill();c.strokeStyle='#35201b';c.lineWidth=.8;c.stroke();
  line('#fff4ca',.6,-1.8,dig?7:3,1.8,dig?7:3);
  c.restore();
  for(let i=0;i<6&&frame>=5&&frame<10;i++){
   const t=(frame-4)/5;
   line(dig?'#965c31':'#ffd55a',1.5,36+(i-2)*6*t,-12-13*t*(1-t)*(i%3+1),36+(i-2)*7*t,-10-13*t*(1-t)*(i%3+1));
  }
 }else if(melee){
  c.translate(lunge+6,-19);c.rotate(hit*2-1.35);
  c.beginPath();c.moveTo(6,-28);c.quadraticCurveTo(47,-8,26,18);c.quadraticCurveTo(41,-7,6,-28);
  c.fillStyle='#ffedaaed';c.fill();c.strokeStyle='#fff';c.lineWidth=.75;c.stroke();
 }else if(job==='hunt'||job==='shoot'){
  line('#78421d',2,19,-37,25,-31,26,-22,19,-13);
  line('#fff0c5',.7,19,-37,19-10*Math.max(0,s),-25,19,-13);
  const x=30+(frame<5?-9*s:(frame-5)*5);
  line('#462a19',1.6,x-19,-25,x,-25);line('#e3eaff',1.6,x-4,-27,x,-25,x-4,-23);
 }else if(job==='boat'||job==='fish'){
  if(job==='boat')prop(11,4,11,54);
  const x=26+s*10;
  line('#472510',2,6,-21,x,0);line('#d79647',1,6,-21,x,0);
  if(job==='boat')line('#8d552a',4,x-4,-4,x,1);
  else line('#eee',.7,x,0,x+9,-5-10*hit,x+13,-1,x,0);
  line('#beffff',1,x-6,1,x+5,1);
 }else if(job==='trade'||job==='drink'||job==='write'){
  if(job==='write')line('#432619',2,26+5*s,-20,30+5*s,-9);
  else{
   c.translate(28-18*hit,-13-18*hit);
   if(job==='trade'){c.strokeStyle='#ffca36';c.lineWidth=2;c.beginPath();c.arc(0,0,2.7,0,7);c.stroke()}
   else{c.rotate(-hit);line('#6a3726',5,-2,0,2,0);line('#ffe2a0',1,-4,-2,4,-2)}
  }
 }else if(job==='rock'){
  c.translate(24+38*hit,-35+28*hit);c.rotate(angle);
  line('#423736',11,-2,0,3,1);line('#978575',8,-2,-1,3,0);line('#d0baa1',2,-4,-2,1,-4);
 }
 else{
  const heal=job==='heal',x=heal?0:16+37*hit;
  if(job==='fire')prop(14,x,-6,21);
  else for(let i=0;i<5;i++){
   c.strokeStyle=heal?'#9affb8':'#97eaff';c.lineWidth=1.6;
   c.beginPath();c.ellipse(x,-12-i*5,12+5*s,4,0,angle+i,angle+i+4);c.stroke();
  }
 }
 c.restore();
}
