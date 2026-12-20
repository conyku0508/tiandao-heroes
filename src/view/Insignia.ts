import {identity} from '../data/people';
import type {Beast} from '../systems/duties';

type C=CanvasRenderingContext2D;
const ink='#261b1e',gold='#ffc75c',silver='#d1e7e7';
const dyes=['#942e2a','#1e6663','#375080','#84415f','#a95822','#514079','#485925','#24638c','#614337','#b57224','#8c252f','#424855'];
export function costume(name:string){
 const d=identity(name);
 const n=d.serial;
 const role=d.role;
 const hat=d.hat||({武將:'銅盔',官員:'黑冠',道士:'道冠',學士:'綸巾',船夫:'竹笠'} as Record<string,string>)[role]||'斜巾';
 const gear=d.gear||({武將:'槍',官員:'卷',學士:'筆',船夫:'槳',道士:'符'} as Record<string,string>)[role]||'棍';
 const coat=({關勝:'#186048',林沖:'#853630',魯智深:'#b5651f',李逵:'#423538',郭盛:'#b7c8cf',單廷珪:'#293444',魏定國:'#b32618',安道全:'#258374'} as Record<string,string>)[name]||dyes[(n*7)%12];
 return {...d,name,coat,hat,gear};
}
export function faceKey(name:string,portrait?:number){
 if(portrait!==undefined)return portrait<16?'man'+portrait:'support'+(portrait-16);
 if(/娘|公主|瓊英|潘金蓮|潘巧雲|李師師|金翠蓮|張氏|賈氏|錦兒|王婆|閻婆|宋玉蓮|白秀英|玉嬌枝|李巧奴|李瑞蘭/.test(name))return 'support12';
 const d=costume(name);
 if(name==='關勝')return 'man11';
 if(d.hat==='光頭')return 'man0';
 if(d.hat.includes('髯'))return 'man11';
 if(d.hat==='道冠')return 'support3';
 if(d.role==='官員')return 'man9';
 if(d.role==='學士'||d.role==='醫生')return 'man15';
 const options=d.role==='武將'?[1,3,12,13,4]:[2,4,6,8,10,11,12];
 return 'man'+options[d.serial%options.length];
}
function tools(c:C){
 function shape(color:string,...p:number[]){
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=ink;c.lineWidth=.7;c.stroke();
 }
 function line(color:string,w:number,...p:number[]){
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.strokeStyle=color;c.lineWidth=w;c.stroke();
 }
 function dot(color:string,x:number,y:number,r:number,h=r){
  c.beginPath();c.ellipse(x,y,r,h,0,0,Math.PI*2);c.fillStyle=color;c.fill();c.strokeStyle=ink;c.lineWidth=.6;c.stroke();
 }
 return {shape,line,dot};
}
export function outfit(c:C,d:ReturnType<typeof costume>){
 const {shape,line,dot}=tools(c),{coat,hat,role}=d;
 const metal=role==='武將'||hat.includes('盔')||hat.includes('纓')||/林沖|楊志|關勝/.test(d.name);
 const trim=d.serial%3===0?silver:gold;
 const robe=c.createLinearGradient(-8,0,9,0);
 robe.addColorStop(0,ink);robe.addColorStop(.24,coat);robe.addColorStop(.72,coat);robe.addColorStop(1,ink);
 shape(coat,-7,-23,6,-23,7,-14,10,-6,1,-7,-1,-10,-3,-6,-10,-7,-7,-15);
 c.fillStyle=robe;c.fill();
 shape('#ffffff21',1,-21,6,-22,5,-15,1,-15,3,-10,1,-11);
 line('#160d1e90',.9,-3,-13,-5,-9);line('#fff2d285',.7,4,-13,6,-10);
 shape('#160f263f',-7,-21,-2,-18,-4,-10,-10,-9);
 line(trim,1,-6,-22,1,-17,6,-22);
 if(metal)for(let i=0;i<3;i++)line('#cee2eea0',.8,-5,-20+i*2,1,-18+i*2,6,-20+i*2);
 line(ink,2.6,-6,-14,6,-14);dot(trim,1,-14,1.5);
 line(trim,.9,-9,-8,-3,-7,-1,-10,1,-8,9,-7);
 if(d.name==='魯智深')for(let i=0;i<7;i++)dot('#68351e',i*1.8-5,-23+3*Math.sin(i*.52),1.4);
}
export function headwear(c:C,d:ReturnType<typeof costume>){
 const {shape,line,dot}=tools(c),{coat,hat}=d;
 const trim=d.serial%3===0?silver:gold;
 if(d.name==='關勝')shape('#24191a',-4,-27,6,-27,6,-20,3,-16,2,-18,-2,-13,-3,-21);
 if(d.name==='武松'){line(gold,2,-8,-35,7,-35);dot('#d5922c',0,-35,2);return;}
 const dye=/金|黃|銅/.test(hat)?'#d49231':/白|銀/.test(hat)?silver:/赤|紅|焰/.test(hat)?'#cd3227':/青|綠/.test(hat)?'#187563':/黑/.test(hat)?ink:/紫/.test(hat)?'#944a86':coat;
 if(hat==='竹笠')shape('#c89147',-14,-33,0,-42,14,-34,5,-32);
 else if(/冠|綸巾/.test(hat)){
  shape(hat==='金冠'?gold:'#24253a',-7,-35,-5,-43,4,-44,7,-35);
  line(trim,1.4,-7,-35,6,-35);dot('#ac3022',1,-37,1.4);
  if(hat==='黑冠')line(ink,2,-14,-37,13,-37);
  if(hat==='道冠')line(gold,1.5,-9,-42,8,-40);
 }else if(/纓|盔/.test(hat)){
  shape(dye,-10,-33,-8,-39,-2,-42,5,-41,10,-34,3,-35,1,-32,-2,-35);
  line(trim,1.2,-8,-34,-2,-36,1,-34,8,-35);dot(gold,0,-41,2);
  shape(hat.endsWith('纓')?dye:'#b12520',1,-41,-4,-47,-11,-46,-16,-40,-9,-43,-6,-42);
 }else if(hat==='雙髻'){for(const side of [-1,1]){dot(ink,side*7,-39,4);line(gold,1,side*5,-36,side*11,-38);}}
 else if(hat==='簪花'){for(let i=0;i<5;i++)dot('#f55467',-7+2*Math.cos(i*1.257),-36+2*Math.sin(i*1.257),1.9);dot(gold,-7,-36,1.3);}
 else if(hat==='赤髮'||hat==='亂髮'){
  shape(hat==='赤髮'?'#a43015':ink,-10,-31,-14,-39,-8,-37,-10,-44,-3,-40,1,-46,4,-40,10,-43,8,-36,-3,-36);
 }else if(hat==='長髯'||hat==='紫髯')shape(hat==='紫髯'?'#552541':ink,-5,-27,6,-27,5,-21,-1,-14,0,-19,-4,-20);
 else if(hat==='青斑'){
  shape('#217378',-5,-33,-2,-34,0,-31,-2,-30,-1,-27,-5,-28);
  line(ink,.9,-5,-32,-1,-31);
 }
 else if(hat!=='光頭'){
  line(dye,2.6,-9,-36,-1,-37,7,-36);shape(dye,-7,-35,-16,-31,-11,-30,-15,-25,-6,-32);
  if(hat==='虎巾'||hat==='皮帽'){dot('#b47733',0,-38,9,4);for(const k of [-4,0,4])line(ink,1.3,k,-41,k+1,-38);}
  if(hat==='紋龍')line('#205878',2,-8,-21,-4,-20,-8,-17,-6,-15);
 }
}
export function implement(c:C,gear:string,x:number,y:number){
 const {shape,line,dot}=tools(c);
 c.save();c.translate(x,y);c.rotate(.18);
 const shaft=(l:number)=>{line(ink,2.8,0,8,0,-l);line('#cb8535',1.3,0,8,0,-l);};
 if(gear==='扇'){
  shape('#fff3cc',0,2,-8,-10,-5,-14,0,-16,6,-14,10,-9);
  for(const k of [-5,0,5])line('#8d6439',.7,0,1,k,-12);
 }else if(gear==='弓'){
  line(ink,2.5,-2,-15,4,-10,6,0,3,8,-2,11);line(gold,1,-2,-15,4,-10,6,0,3,8,-2,11);line(silver,.8,-2,-15,-5,0,-2,11);
 }else if(gear==='葫蘆'||gear==='酒'){dot('#b55019',2,-2,5);dot('#e99136',2,-8,3);line(gold,1.5,-1,-6,5,-6);line('#e43629',2,2,-10,9,-7);}
 else if(gear==='盾'||gear==='球'||gear==='石'){dot(gear==='石'?silver:'#8b461c',2,-2,gear==='盾'?8:4);dot(gold,2,-2,2);}
 else if(['符','卷','算','塔'].includes(gear)){
  if(gear==='塔'){for(let j=0;j<3;j++)shape(gold,-6+j,-j*5,0,-7-j*5,6-j,-j*5);}
  else{shape('#ffe4a0',-3,3,-4,-10,5,-11,5,2);for(let j=0;j<3;j++)line('#8c2821',1,-2,-j*3,3,-j*3);}
 }else if(/刀|劍|偃月/.test(gear)){
  const l=gear==='偃月'?28:17;
  shaft(l-8);line(gold,2,-4,5-l/2,4,5-l/2);
  shape(silver,-1,4-l/2,-1,-l,gear==='劍'?2:6,-l+6,3,4-l/2);
 }else{
  const l=/錘|鞭|斧|筆|笛/.test(gear)?13:23;shaft(l);
  c.translate(0,-l);
  if(gear.includes('斧'))shape('#92b2bc',-3,-2,7,-5,7,5,-3,2);
  else if(gear==='錘'||gear==='鏟')shape(silver,-5,-3,5,-3,5,3,-5,3);
  else if(gear==='禪杖'){dot(gold,0,-1,5);dot('#60351a',0,-1,3);line(gold,2,-5,3,5,3);}
  else if(/叉|戟|鉤/.test(gear))line(silver,2,-4,-4,-3,2,3,2,5,-5);
  else if(gear==='旗')shape('#bd3727',0,0,10,3,7,6,10,10,0,8);
  else if(gear==='狼牙'||gear==='炮'){line(ink,6,0,0,0,10);for(const k of [1,5,9])line(silver,1,-3,k,3,k);}
  else if(gear.includes('槍')){shape(silver,-2,2,0,-6,2,2);line('#ec3822',2,0,3,5,7);}
  else if(gear==='槳')shape('#ac6435',0,0,-3,2,-3,11,3,11,3,2);
  else for(const j of [0,4,8])line(gold,1.6,-1,j,1,j);
 }
 c.restore();
}
export function animal(c:C,kind:Beast,s:number){
 const {shape,line,dot}=tools(c);
 const bear=kind==='熊',tiger=kind==='虎',fur=bear?'#653827':tiger?'#ed8e27':'#677b8c';
 if(!bear)line(fur,3,6,0,13,2,16,-3+s*3);
 for(const j of [-7,6])line(ink,3,j,0,j+s*2,6);
 dot(fur,0,-2,bear?10:11,bear?9:6);
 for(const j of [-12,-6])bear?dot(fur,j,-10,2.6):shape(fur,j-2,-6,j,-12,j+2,-6);
 dot(fur,-9,-4,6,5);
 dot('#f8e7c8',-13,-2,bear?3:4,2);dot(ink,-16,-2,1);dot(ink,-11,-5,1);
 if(tiger)for(const j of [-4,0,4,7])line(ink,1.7,j,-7,j+1,-2);
 if(bear)line('#e5c79e',2,-6,0,-3,2,0,0);
}
