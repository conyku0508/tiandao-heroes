import { defineConfig, type Plugin } from 'vite';
import sharp from 'sharp';

// Bake the images used by a new game directly into the hashed entry. One
// delayed image request must never lock out both buttons on the title screen.
function openingArt():Plugin {
 const id='virtual:opening-art';
 return {
  name:'opening-art',
  resolveId(name){if(name===id)return '\0'+id;},
  async load(name){
   if(name!=='\0'+id)return;
   const images:Record<string,string>={};
   const widths:Record<string,number>={
    chiefs:1008,companions:1008,officers:1008,hamlets:1212,
    'chief-sprites':560,'support-sprites':560,'dense-heroes-atlas':560
   };
   for(const [key,width] of Object.entries(widths)){
    const file='public/assets/'+key+'.png';
    this.addWatchFile(file);
    const bytes=await sharp(file).resize({width,withoutEnlargement:true})
     .webp({quality:86,smartSubsample:true}).toBuffer();
    images[key]='data:image/webp;base64,'+bytes.toString('base64');
   }
   // Only one cell of the old atlas is needed when crossing water.
   const file='public/assets/fortress-atlas.png';
   this.addWatchFile(file);
   const sheet=sharp(file),{width,height}=await sheet.metadata();
   const w=Math.floor(width/4),h=Math.floor(height/4);
   const boat=await sheet.extract({left:width-w,top:height-h,width:w,height:h}).resize(48,48).png().toBuffer();
   images.boat='data:image/png;base64,'+boat.toString('base64');
   return 'export default '+JSON.stringify(images);
  }
 };
}
export default defineConfig({base:'/tiandao-heroes/',plugins:[openingArt()]});
