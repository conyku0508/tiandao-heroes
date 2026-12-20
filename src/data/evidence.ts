// Columns follow the traditional Chinese UI, including maximum health before virtues.
const complete:Record<string,number[]>={
 安道全:[17,34,89,63,63,94,27],郁保四:[57,12,13,89,58,63,44],
 白勝:[31,25,17,79,40,34,32],阿里奇:[61,39,42,93,47,58,31],
 朱武:[30,27,91,86,76,40,51]
};
const three:Record<string,number[]>={
 柴進:[73,69,82],燕青:[79,93,84],兀顏光:[87,83,81],李助:[53,67,87],
 花榮:[79,96,77],包道乙:[61,90,85],鄭彪:[73,79,86],兀顏延壽:[68,67,81],
 賀重寶:[65,53,81],耶律得重:[66,60,79],王寅:[82,62,77],裴宣:[40,59,84],
 公孫勝:[37,62,93],蔣敬:[34,58,86],蕭讓:[36,58,82],馬靈:[57,83,87],
 喬冽:[57,55,90],戴宗:[57,76,70]
};
export function evidence(name:string){
 if(complete[name]){
  const [strength,skill,intelligence,health,honour,kindness,bravery]=complete[name];
  return {strength,skill,intelligence,health,honour,kindness,bravery,provisional:false,
   reference:name==='朱武'?'人物截圖':'Wiki3'};
 }
 // Virtues are fixed. The 1122 screenshot also shows developed skills, which
 // must not be substituted for opening abilities.
 if(name==='扈三娘')return {honour:52,kindness:84,bravery:79,health:88,reference:'截圖 · 臂技智暫定'};
 if(three[name]){
  const [strength,skill,intelligence]=three[name];
  return {strength,skill,intelligence,reference:'攻略 · 部分暫定',
   ...(name==='燕青'?{honour:95,kindness:78,bravery:86}:{})};
 }
 return {};
}
