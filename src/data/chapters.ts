import {heroDefinitions,RULES} from './rules';

export type Choice={period:number;leader:string};
export type Person={
 name:string;profession:string;strength:number;skill:number;intelligence:number;
 health:number;honour?:number;kindness?:number;bravery?:number;
 alias?:string;portrait?:number;rank?:number;second?:string;provisional?:boolean;
};
const leaders:Person[]=[];
// The seven attributes and trades are from 青衫's opening selection tables.
// Portrait order is also the cell order in the original 4 by 4 atlas.
function leader(name:string,alias:string,profession:string,rank:number,
 strength:number,skill:number,intelligence:number,health:number,honour:number,kindness:number,bravery:number,second?:string){
 leaders.push({name,alias,profession,rank,strength,skill,intelligence,health,honour,kindness,bravery,second,portrait:leaders.length});
}
leader('魯智深','花和尚','刁民',3,96,59,58,99,83,58,96);
leader('楊志','青面獸','刁民',3,88,76,79,97,92,79,90);
leader('武松','行者','刁民',3,94,78,62,99,84,70,94);
leader('林沖','豹子頭','刁民',2,92,85,69,95,91,82,86);
leader('史進','九紋龍','村民',3,90,79,64,97,78,75,94);
leader('晁蓋','托塔天王','村民',4,81,72,68,95,86,79,85);
leader('李俊','混江龍','村民',4,71,81,68,91,72,82,79);
leader('李應','撲天鵰','村民',4,67,87,77,94,70,73,80);
leader('樊瑞','混世魔王','道士',3,63,67,88,88,83,75,77,'盜賊 2');
leader('宋江','及時雨','村民',3,54,66,82,89,84,100,67,'學士 1');
leader('李逵','黑旋風','刁民',2,96,57,10,100,54,12,96);
leader('田虎','晉王','刁民',5,82,72,51,95,69,41,84,'山居者 3');
leader('王慶','楚王','刁民',4,71,62,75,96,51,40,89,'色男 3');
leader('方臘','聖公','刁民',5,76,68,71,96,72,64,82,'山居者 5');
leader('耶律輝','遼主','刁民',5,54,81,64,97,1,76,63,'山居者 5');

// Public domain novel, chapter 71, in seating order.
export const stars=(`宋江 盧俊義 吳用 公孫勝 關勝 林沖 秦明 呼延灼 花榮 柴進 李應 朱仝
魯智深 武松 董平 張清 楊志 徐寧 索超 戴宗 劉唐 李逵 史進 穆弘
雷橫 李俊 阮小二 張橫 阮小五 張順 阮小七 楊雄 石秀 解珍 解寶 燕青
朱武 黃信 孫立 宣贊 郝思文 韓滔 彭玘 單廷珪 魏定國 蕭讓 裴宣 歐鵬
鄧飛 燕順 楊林 凌振 蔣敬 呂方 郭盛 安道全 皇甫端 王英 扈三娘 鮑旭
樊瑞 孔明 孔亮 項充 李袞 金大堅 馬麟 童威 童猛 孟康 侯健 陳達
楊春 鄭天壽 陶宗旺 宋清 樂和 龔旺 丁得孫 穆春 曹正 宋萬 杜遷 薛永
施恩 李忠 周通 湯隆 杜興 鄒淵 鄒潤 朱貴 朱富 蔡福 蔡慶 李立
李雲 焦挺 石勇 孫新 顧大嫂 張青 孫二娘 王定六 郁保四 白勝 時遷 段景住`).split(/\s+/);
function option(id:number,region:string,base='',team='',limited=false){
 return {chief:leaders[id],region,base,limited,team:team?team.split(' '):[]};
}
export const chapters=[
 {year:1101,month:4,title:'江湖初起',options:[
  option(0,'京畿'),option(1,'河北'),option(2,'京畿'),option(3,'山東'),option(4,'陝西','少華山','朱武 陳達 楊春')]},
 {year:1106,month:1,title:'群雄聚義',options:[
  option(0,'山東','二龍山','施恩 周通 曹正 孫二娘 張青 武松 楊志 李忠'),
  option(5,'山東','梁山泊','阮小五 阮小二 阮小七 公孫勝 吳用 朱貴 宋萬 杜遷 劉唐 林沖'),
  option(6,'湖北','揭陽鎮','張橫 張順 童威 童猛 穆弘 穆春 李立'),
  option(7,'淮南','李家莊','扈三娘 扈成 杜興'),option(8,'淮南','芒碣山','項充 李袞'),
  option(9,'山東'),option(10,'江南')]},
 {year:1121,month:1,title:'風雲際會',options:[
  option(9,'山東','梁山泊',stars.slice(1).join(' ')),
  option(11,'河北','汾陽','',true),option(12,'淮西','房山','',true),
  option(13,'江南','清溪','',true),option(14,'遼','燕京','',true)]}
];
export const opening=(c:Choice)=>chapters[c.period]?.options.find(o=>o.chief.name===c.leader);
export function roster(c?:Choice):Person[]{
 if(!c)return heroDefinitions.map(d=>({...d,health:100}));
 const o=opening(c);
 if(!o)throw Error('無法辨識劇本或首領');
 return [o.chief,...o.team.map(name=>{
  const known=leaders.find(d=>d.name===name);
  if(known)return known;
  if(name==='朱武')return {name,portrait:companionArt(name),alias:'神機軍師',profession:'學士',strength:30,skill:27,intelligence:91,health:86,honour:76,kindness:40,bravery:51};
  const profession=/阮小|張橫|張順|童威|童猛/.test(name)?'船夫':/朱貴|孫二娘|施恩|李立/.test(name)?'酒商':/吳用|蕭讓|蔣敬/.test(name)?'學士':/杜興|朱富/.test(name)?'商人':/湯隆|孟康|凌振/.test(name)?'工匠':name==='公孫勝'?'道士':'村民';
  const [strength,skill,intelligence]=profession==='學士'?[42,70,94]:profession==='船夫'?[76,81,56]:[72,65,60];
  return {name,portrait:companionArt(name),profession,strength,skill,intelligence,health:90,provisional:true,
   ...(name==='吳用'?{alias:'智多星',portrait:15}:{}),...(name==='燕青'?{honour:95,kindness:78,bravery:86}:{})};
 })];
}
export function calendar(c:Choice,tick:number){
 const chapter=chapters[c.period],elapsed=Math.floor(tick/RULES.dayTicks);
 const months=chapter.month-1+Math.floor(elapsed/10);
 const month=1+months%12,year=chapter.year+Math.floor(months/12);
 return {year,month,day:elapsed%10+1,winter:month<=2||month===12};
}

// Values in the guide's fortress table. Wandering chiefs use the prototype cap.
export const limits:Record<string,number>={少華山:171,二龍山:116,梁山泊:137,揭陽鎮:133,李家莊:118,芒碣山:131,汾陽:197,房山:115,清溪:170,燕京:175};
const companions='阮小五 阮小二 阮小七 公孫勝 朱貴 宋萬 杜遷 劉唐 朱武 陳達 楊春 盧俊義 扈三娘 孫二娘 顧大嫂 燕青'.split(' ');
function companionArt(name:string){
 const index=companions.indexOf(name);
 return index<0?undefined:index+16;
}
