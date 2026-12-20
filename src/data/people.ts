import ratings from "./storyStats.json";
import readings from "./reading.json";
import {evidence} from './evidence';
import records from './register.json';
import stories from './chronicles.json';
export const names=Object.keys(records);
export function identity(name:string){
 const [alias,role,hat,gear,bio]=records[name as keyof typeof records]??['','村民','','','青嶺寨舊部。'];
 const serial=names.indexOf(name)+1;
 return {alias,role,hat,gear,bio:stories[name as keyof typeof stories]??bio,serial};
}
export function draft(name:string){
 const {role:profession,alias}=identity(name);
 const row=ratings[name as keyof typeof ratings];
 const [strength,skill,intelligence,health,honour,kindness,bravery]=row?.slice(0,7).map(Number)??[];
 const known=evidence(name);
 if(!row&&!known.strength)throw Error('缺少人物數值 '+name);
 return {name,alias,profession,strength,skill,intelligence,health,honour,kindness,bravery,
  provisional:true,...known};
}

export const attributes=['strength','skill','intelligence','health','honour','kindness','bravery'] as const;
export const labels=['臂力','技能','智力','體力','忠義','仁愛','勇氣'];
export function assessment(name:string){
 const row=ratings[name as keyof typeof ratings];
 const source=evidence(name);
 const estimated=attributes.map(k=>!!row&&!(k in source));
 const reason=String(row?.[7]??'七項沿用已有資料');
 return {estimated,reason,reading:readings[name as keyof typeof readings]??'',
  basis:reason.includes('事蹟待考')?'職責暫估':row?'情節推估':'已有資料'};
}
