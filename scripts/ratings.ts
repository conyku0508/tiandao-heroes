import {catalogue} from '../src/data/chapters';
import {assessment,labels,attributes,identity} from '../src/data/people';
const rows=[['序號','姓名','綽號','職業',...labels,'暫定欄位','資料出處','評定理由','延伸閱讀']];
for(const p of catalogue()){
 const {estimated,basis,reason,reading}=assessment(p.name);
 const {serial,alias}=identity(p.name);
 rows.push([String(serial),p.name,alias,p.profession,...attributes.map(k=>String(p[k])),
  labels.filter((_,i)=>estimated[i]).join('、'),p.reference??(p.provisional?basis:'青衫攻略'),reason,reading]);
}
console.log('\ufeff'+rows.map(row=>row.map(s=>'"'+s.replaceAll('"','""')+'"').join(',')).join('\r\n'));
