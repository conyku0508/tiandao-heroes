import type {World,Building,Hero} from './world';
import type {BuildingKind} from '../data/rules';
import {professions} from './residents';
import areas from '../data/regions.json';
export const regions:Record<string,Record<string,string>>=areas;
export const geography:Record<string,string>={
 遼:'燕京扼住北方關道，城外草原與山林交錯。',河北:'太行群山東接大名府，山寨與州城隔河相望。',山東:'水泊蘆蕩綿延，東有青州群山，北望登州海岸。',京畿:'東京汴河穿城，是商旅與朝廷軍馬匯聚之地。',河南:'洛水兩岸多良田，西往關中須經山口。',陝西:'華州南倚秦嶺，少華山隘口易守難攻。',淮西:'山南丘陵延至淮水，房山據險控路。',湖北:'揭陽江畔舟楫往來，黃門山俯瞰商道。',湖南:'江州臨水，漁舟鹽船聚集於渡口。',淮南:'獨龍岡三莊相望，盤陀小道穿過林地。',江南:'太湖水網連接蘇杭，清溪背山，便於屯糧。'
};
export const wildlife=['狼','熊','虎'] as const;
export type Beast=typeof wildlife[number];
export function beast(w:World,i:number){
 const region=Math.max(0,Object.keys(regions).indexOf(w.site?.region??''));
 return wildlife[(i*7+region+Math.floor(i/64)*3)%3];
}
const skills:Partial<Record<BuildingKind,string>>={clinic:'醫生',headquarters:'學士',barracks:'工匠','training-ground':'武將',housing:'村民',bridge:'工匠',fence:'工匠',road:'工匠'};
export function suitability(w:World,h:Hero,b:Building){
 const d=w.people[h.id],role=professions[b.kind]??skills[b.kind];
 const stat:'strength'|'skill'|'intelligence'=b.progress<1||b.kind==='farmland'||b.kind==='training-ground'?'strength':['market','tavern','clinic','headquarters'].includes(b.kind)?'intelligence':'skill';
 return {stat,role,fit:role===d.profession||d.second?.startsWith(role+' ')?1:0,value:d[stat],label:{strength:'臂',skill:'技',intelligence:'智'}[stat]};
}
export function recommended(w:World,b:Building){
 return [...w.state.heroes].sort((x,y)=>{
  const a=suitability(w,x,b),z=suitability(w,y,b);
  return Number(!!x.recovery)-Number(!!y.recovery)||z.fit-a.fit||z.value-a.value||x.id-y.id;
 });
}
