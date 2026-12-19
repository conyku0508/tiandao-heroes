import type Phaser from 'phaser';
import sources from 'virtual:opening-art';

const root=import.meta.env.BASE_URL+'assets/';
const extension=import.meta.env.PROD?'.webp':'.png';
export const leaderSheet=sources.chiefs;

function readImage(src:string,ms:number){
 return new Promise<HTMLImageElement>((resolve,reject)=>{
  const img=new Image();
  function finish(success:boolean){
   window.clearTimeout(timer);
   img.onload=null;img.onerror=null;
   if(success)resolve(img);
   else{
    img.removeAttribute('src');
    reject(new Error('圖片讀取失敗'));
   }
  }
  const timer=window.setTimeout(()=>finish(false),ms);
  img.onload=()=>finish(img.naturalWidth>0);
  img.onerror=()=>finish(false);
  img.src=src;
 });
}

async function loadBatch(textures:Phaser.Textures.TextureManager,files:Record<string,string>,progress:(n:number,total:number)=>void){
 const missing=Object.entries(files).filter(([key])=>!textures.exists(key));
 let done=0,failed=false;
 const images=await Promise.all(missing.map(async ([key,src])=>{
  let img:HTMLImageElement;
  try{
   img=await readImage(src,src.startsWith('data:')?4000:8000);
  }catch{
   // Fallback to the original PNG if the browser cannot decode WebP.
   const file=src.startsWith('data:')?key:src.slice(root.length,src.lastIndexOf('.'));
   try{img=await readImage(root+file+'.png',8000);}
   catch{failed=true;throw Error('無法載入圖片 '+file+'，請檢查網路後重試。');}
  }
  if(!failed)progress(++done,missing.length);
  return {key,img};
 }));
 // Do not mutate Phaser's texture manager until the complete set is available.
 for(const {key,img} of images)textures.addImage(key,img);
}
export function openingImages(textures:Phaser.Textures.TextureManager,progress:(n:number,total:number)=>void){
 return loadBatch(textures,sources,progress);
}
export function legacyImages(textures:Phaser.Textures.TextureManager,progress:(n:number,total:number)=>void){
 const files:Record<string,string>={};
 for(const file of ['courtyards','island','mountain-atlas','fortress-atlas','dense-fortress-atlas']){
  files[file==='dense-fortress-atlas'?'dense-atlas':file]=root+file+extension;
 }
 for(const key of ['plain','forest','hill','rock','river','road'])files[key]=root+key+'.png';
 return loadBatch(textures,files,progress);
}
