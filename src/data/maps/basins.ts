import type {Tile} from '../../systems/world';
import areas from '../regions.json';

export const sites=Object.entries(areas).flatMap(([region,towns])=>Object.entries(towns)
 .filter(([,limit])=>limit!=='---').map(([title,limit])=>({title,region,limit:Number(limit)})));

export const descriptions:Record<string,string>={
 梁山泊:'黃河決口積成水泊，蘆蕩分隔北汊和南湖。聚義堂踞坡，沿金沙灘過橋可拓南岸。',
 蘇州:'太湖東岸水陸並行。城河環繞街坊，沿直渠架橋，運糧和漁業可分岸經營。',
 清溪:'睦州清溪依山臨水，兩條支溪在谷口相會。中央河階平整，適合集中設寨。',
 芒碣山:'取黃淮平原上的芒碭諸丘為意象。兩溪穿過林丘，鞍部的道路連通坡下平田。',
 少華山:'山脊從秦嶺向北跌落，寨中有一片河谷梯田。穿過東口可沿溪開墾。',
 二龍山:'雙峰之間留有狹長坡道，北坡林深。由山門下行可到溪畔平地。',
 燕京:'北倚燕山、西接山麓，沖積平原向東南展開。河道自西北出山。',
 汾陽:'西側山地向汾河谷地逐級降低，東岸多平田，水路穿行於村落間。',
 杭州:'西有湖山，南臨大江，北面水道銜接城郊平原。'
};
export function regionalTile(title:string,x:number,y:number):Tile{
 const slot=sites.findIndex(s=>s.title===title),region=sites[slot]?.region??title;
 const wet=title==='梁山泊',urban=title==='蘇州',valley=title==='清溪',groves=title==='芒碣山';
 const mountain=/山$|瓦罐寺/.test(title);
 const seed=slot<0?title.charCodeAt(0)%73:slot;
 const wave=Math.sin(x*.31+y*.1+seed)+.7*Math.cos(y*.39-x*.18);
 const cell=(kind:Tile['kind'],z=0)=>({x,y,z,kind});
 const ellipse=(a:number,b:number,w:number,h:number)=>Math.hypot((x-a)/w,(y-b)/h);
 const mound=(a:number,b:number,w:number,h:number,top:number)=>top*Math.max(0,1-ellipse(a,b,w,h));
 // A common ford and level plots keep all 17 authored starts compatible.
 const core=x>=18&&x<=38&&y>=26&&y<=38;
 const road=x===30&&y>=18&&y<=46||y===29&&x>=12&&x<49||y===37&&x>=27&&x<=34;
 const bend=x<18?18-x:x>38?38-x:0;
 const mid=32+Math.round(bend*.24+Math.sin(bend*.4)*1.6);
 let water=y>=mid&&y<=mid+(mountain?0:2)||!mountain&&x>=24&&x<=25&&y>=20&&y<32;
 let height=0;
 if(wet){
  water ||= ellipse(13,24,11,9)+wave*.08<1||ellipse(48,33,12,10)+wave*.08<1||
    ellipse(30,46,19,5)+wave*.07<1||Math.abs(ellipse(31,31,21,16)-1)<.09||
    y<26&&Math.abs(x-24-3*Math.sin((y-20)*.31))<1.4||
    y>=37&&Math.abs(x-41-4*Math.cos(y*.26))<1.5;
  height=Math.max(mound(32,22,9,8,4.8),mound(39,24,6,7,3.8),mound(23,38,9,6,2.7),mound(11,9,13,10,4),mound(54,53,11,13,4));
 }else if(urban){
  water=(x===14||x===15||x===47||x===48||y===14||y===15||y===48||y===49)||
   [23,32,41].includes(y)||[24,39].includes(x)||ellipse(2,56,13,16)<1;

  height=mound(6,8,11,10,2.5);
 }else if(valley){
  water ||= y<25&&Math.abs(x-31-(25-y)*(x<31?-1:1))<1.5||
   y>=35&&Math.abs(x-39-(y-35)*.62)<1.2||y===21&&x>=20&&x<=44||
   x===40&&y>=21&&y<=36;
  height=Math.max(0,(Math.abs(x-31)-17)*.34,(18-y)*.31,(y-48)*.28)+wave*.7;
 }else if(groves){
  water ||= Math.abs(x-23-4*Math.sin(y*.22))<1.15||Math.abs(y-20-3*Math.sin(x*.21))<1;
  height=Math.max(mound(35,21,9,7,4),mound(18,23,8,6,3),mound(39,39,10,8,3),mound(16,48,8,11,3),mound(52,15,10,11,4));
 }else{
  const basin=region==='江南'||region==='湖南'||region==='湖北';
  const north=title==='燕京'||region==='遼',west=title==='汾陽'||region==='陝西';
  const stream=14+seed%7+Math.sin((y+seed)*.19)*4+(north?y*.5:0);
  water ||= Math.abs(x-stream)<(basin?2:1)||basin&&ellipse(9,43,10,15)<1||
   title==='杭州'&&ellipse(12,22,10,8)<1||title==='汾陽'&&Math.abs(x-46-3*Math.sin(.19*y))<2;
  const ridge=mountain?Math.max(mound(23,19,15,14,6),mound(39,18,12,13,6),mound(46,42,12,15,5)):0;
  height=Math.max(ridge,west?(21-x)*.32:0,north?(22-y)*.28:0,
   mound(9+seed%13,8+seed%10,14,11,basin?2:4),mound(53,42+seed%14,13,14,3.5))+wave*.55;
 }
 if(core){
  if(y>=32&&y<=(mountain?32:34)||!mountain&&(x===24||x===25)&&y<32)return cell('river');
  // The keep sits on the first terrace. All multi-cell footprints stay level.
  if(!road&&(wet||groves||valley)&&((x>=36&&y===26)||(x===19&&y>=36)||(x===21&&y===27)))return cell('forest');
  const terrace=(mountain||wet||valley)&&y<=27&&x>=30&&x<=34?1:0;
  return cell(road?'road':'plain',terrace);
 }
 if(water)return cell('river');
 const z=Math.max(0,Math.min(6,Math.floor(height)));
 if(road)return cell('road',z);
 if(z>=4&&wave>-.35)return cell('rock',z);
 const copse=Math.sin(.48*x+.12*y+seed)+Math.cos(.38*y-.14*x)+Math.sin(.28*y+.25*x);
 if(copse>(urban?2.3:groves?.35:mountain||wet?.95:1.35)-z*.26)return cell('forest',z);
 return cell(z?'hill':'plain',z);
}
