import records from './register.json';
export const names=Object.keys(records);
export function identity(name:string){
 const [alias,role,hat,gear,bio]=records[name as keyof typeof records]??['','村民','','','青嶺寨舊部。'];
 const serial=names.indexOf(name)+1;
 return {alias,role,hat,gear,bio,serial};
}
export function draft(name:string){
 const {role:profession,serial:i,alias}=identity(name);
 const martial=['武將','壯士','山居者'].includes(profession);
 const learned=['學士','官員','道士','醫生'].includes(profession);
 return {name,alias,profession,strength:(martial?75:learned?30:50)+i*17%24,
  skill:(profession==='工匠'||profession==='船夫'?74:56)+i*11%25,
  intelligence:(learned?78:44)+i*13%23,health:90,provisional:true};
}
