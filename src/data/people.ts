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
 // Role-based design estimates. Published fields always override this fallback.
 const profiles:Record<string,number[]>={
  武將:[82,74,61],壯士:[80,68,47],盜賊:[56,82,62],山居者:[78,84,57],
  學士:[35,57,83],道士:[42,65,86],醫生:[32,53,81],官員:[38,49,73],
  船夫:[74,83,54],商人:[52,63,70],酒商:[60,62,59],工匠:[66,84,61]
 };
 const [strength,skill,intelligence]=profiles[profession]??[60,57,55];
 const adjustments:Record<string,number[]>={
  吳用:[28,63,98],盧俊義:[97,89,78],關勝:[93,82,80],呼延灼:[90,80,77],
  秦明:[94,74,51],張清:[76,94,72],張順:[84,91,69],徐寧:[84,87,74],
  凌振:[65,94,77],項充:[75,85,59],李袞:[74,83,58],扈三娘:[83,75,65],
  湯隆:[77,89,54],童威:[76,85,55],阮小二:[82,87,61],阮小五:[80,84,58],阮小七:[84,88,52]
 };
 const [arm,art,mind]=adjustments[name]??[strength,skill,intelligence];
 return {name,alias,profession,strength:arm,skill:art,intelligence:mind,health:90,provisional:true,...evidence(name)};
}
