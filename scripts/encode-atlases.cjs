// Deployment encoding only. Keep the full resolution PNG sources intact.
const fs=require('node:fs/promises');
const sharp=require('sharp');
(async()=>{
 let before=0,after=0;
 for(const name of await fs.readdir('public/assets')){
  if(!name.endsWith('.png'))continue;
  const file='public/assets/'+name;
  const {size}=await fs.stat(file);
  if(size<500000)continue;
  const result=await sharp(file).webp({quality:95,alphaQuality:100,smartSubsample:true})
   .toFile('dist/assets/'+name.slice(0,-4)+'.webp');
  before+=size;after+=result.size;
 }
 console.log('Full-size atlases (bytes)',before,'->',after);
})().catch(err=>{console.error(err);process.exit(1)});
