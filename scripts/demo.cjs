// A file:// friendly combat sandbox. No network, IndexedDB or persistent state.
const fs=require('node:fs'),sharp=require('sharp'),esbuild=require('esbuild');
(async()=>{
 const images={};
 for(const key of ['marshfolk','riverfolk','warriors','implements']){
  const buf=await sharp('public/assets/'+key+'.png').resize(720).webp({quality:87}).toBuffer();
  images[key]='data:image/webp;base64,'+buf.toString('base64');
 }
 const pages=require('../src/data/figurePages.json');
 for(const [i,page] of pages.entries())if(page.includes('史文恭')){
  images['people-'+i]='data:image/webp;base64,'+fs.readFileSync('public/people/'+i+'.webp').toString('base64');
 }
 const js=await esbuild.build({entryPoints:['scripts/demo.ts'],define:{'import.meta.env.BASE_URL':'"./"'},bundle:true,write:false,minify:true});
 const sheet=fs.readFileSync('src/landscape.css','utf8');
 const css=sheet.slice(sheet.indexOf('#council{'));
 fs.writeFileSync(process.argv[2]||'/tmp/Army.html',`<!DOCTYPE html><html lang="zh-Hant"><meta charset=utf-8>
 <meta name="viewport" content="width=device-width, initial-scale=1"><title>天導群英錄 · 分隊演練</title>
 <style>${css}
 *{box-sizing:border-box}body{font-family:serif;margin:0;display:grid;place-items:center;min-height:100dvh;background:radial-gradient(ellipse at 40% 30%,#486957,#152a2e)}
 button{background:linear-gradient(#fffef8,#e0dac8);border:2px outset #efe8cf;cursor:pointer}
 #council{width:min(96vw,780px);height:min(96dvh,460px);padding:6px;display:grid;gap:6px;grid-template-rows:auto 1fr auto}
 .c-title{font-weight:bold;min-height:44px}#council .c-title button{margin-left:4px;color:#162f42}
 #council .c-log{padding:6px;min-height:32px}#council .unit-card .clash{width:35%}
 @media(max-height:390px){#council .unit-card .clash{width:25%}}
 @media(max-width:560px){.c-title{flex-wrap:wrap}#council .unit-card .clash{float:none;width:78%;margin:4px auto}.unit-kit{grid-template-columns:repeat(3,1fr)}#council .army-tools button{padding:0}}
 </style><main id="council"><div class="c-title">梁山泊　·　分隊演練<div><button id="reset">重配</button><button id="launch">出陣</button></div></div>
 <section>準備畫像…</section><div class="c-log">試作版　資料只留在本頁，不影響正式存檔。</div></main>
 <script>window.art=${JSON.stringify(images)};${js.outputFiles[0].text}</script></html>`);
})();
