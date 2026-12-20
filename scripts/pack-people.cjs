// node scripts/pack-people.cjs <directory containing people-0.png ... people-18.png>
const sharp=require('sharp'),fs=require('node:fs'),path=require('node:path');
const pages=require('../src/data/figurePages.json');
(async()=>{
 fs.mkdirSync('public/people',{recursive:true});
 for(const i of pages.keys()){
  const input=path.join(process.argv[2],'people-'+i+'.png');
  const file='public/people/'+i+'.webp';
  if(fs.existsSync(file)&&fs.statSync(input).mtimeMs<fs.statSync(file).mtimeMs)continue;
  const {width,height,hasAlpha}=await sharp(input).metadata();
  if(width!==height||!hasAlpha)throw Error(input);
  await sharp(input).resize(960).webp({quality:92,smartSubsample:true}).toFile(file);
 }
})();
