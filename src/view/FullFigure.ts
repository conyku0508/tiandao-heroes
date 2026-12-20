import pages from '../data/figurePages.json';
// Sheet order, left to right. Pixel bounds refer to the 1254 px masters.
// The hands and weapons on these full figures are painted together.
export const figures=[
 '魯智深','施恩','周通','曹正','孫二娘','張青','武松','楊志',
 '李忠','林沖','呂方','吳用','晁蓋','宋江','李逵','公孫勝',
 '阮小五','阮小二','阮小七','朱貴','宋萬','杜遷','劉唐','史進',
 '盧俊義','關勝','扈三娘','安道全','白秀英','花榮','湯隆','蔡京',
 '李俊','李應','樊瑞','田虎','王慶','方臘','耶律輝','燕青',
 '秦明','呼延灼','柴進','董平','焦挺','張清','時遷','顧大嫂',...pages.flat()
];
const frames=new Map(figures.map((name,index)=>[name,index]));
export const hasFigure=(name:string)=>frames.has(name);
const plate=(index:number)=>['marshfolk','riverfolk','warriors'][index>>4]??'people-'+((index>>4)-3);
const pending=new WeakMap<Phaser.Textures.TextureManager,Map<string,Promise<void>>>();
export function ready(scene:Phaser.Scene,name:string){
 const i=frames.get(name);
 return i!==undefined&&scene.textures.exists(plate(i));
}
export async function loadFigures(scene:Phaser.Scene,names:string[]){
 const textures=scene.textures;
 const jobs=pending.get(textures)??new Map<string,Promise<void>>();
 pending.set(textures,jobs);
 await Promise.all(names.map(name=>{
  const index=frames.get(name);
  if(index===undefined||index<48)return;
  const key=plate(index);
  if(textures.exists(key))return;
  if(!jobs.has(key)){
   const image=new Image();
   image.src=import.meta.env.BASE_URL+'people/'+((index>>4)-3)+'.webp';
   jobs.set(key,image.decode().then(()=>{
    if(!textures.exists(key))textures.addImage(key,image);
   }).catch(()=>{setTimeout(()=>jobs.delete(key),5000)}));
  }
  return jobs.get(key);
 }));
}
export function drawFigure(scene:Phaser.Scene,c:CanvasRenderingContext2D,name:string,walk:boolean,s:number,v:number){
 const index=frames.get(name);
 if(index===undefined)return false;
 const key=plate(index);
 if(!scene.textures.exists(key))return false;
 const source=scene.textures.get(key).getSourceImage() as HTMLImageElement;
 const row=Math.floor(index%16/4),col=index%4;
 const cuts=index<16?[0,314,625,938,1254]:index<32?[0,310,625,940,1254]:index<48?[0,313,625,938,1254]:[0,313.5,627,940.5,1254];
 const x=Math.round(col*source.width/4),y=Math.round(cuts[row]*source.height/1254);
 const width=Math.round((col+1)*source.width/4)-x,height=Math.round(cuts[row+1]*source.height/1254)-y;
 const size=['魯智深','李逵','關勝','宋萬'].includes(name)?51:48;
 const shift=walk?Math.abs(v)*1.8:(1-v)*.55;
 c.save();
 c.fillStyle='#271d2170';c.beginPath();c.ellipse(0,-1,14,3,0,0,Math.PI*2);c.fill();
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 if(!walk){
  c.drawImage(source,x,y,width,height,-size/2,-size-shift,size,size+shift);
 }else{
  // Keep the upper silhouette intact. Opposing strides start below the robe.
  const legs=Math.round(height*.14),body=height-legs,h=size*body/height;
  c.drawImage(source,x,y,width,body,-size/2,-size-shift,size,h);
  for(const side of [-1,1]){
   c.save();
   c.translate(0,h-size-shift);c.transform(1,0,side*s*.37,1,0,0);
   c.drawImage(source,x+(side>0?width/2:0),y+body,width/2,legs,
    side<0?-size/2:0,-.3,size/2,size-h+.3+shift-Math.max(0,side*v)*3);
   c.restore();
  }
 }
 c.restore();
 return true;
}
