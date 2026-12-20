// Usage: with Vite running, BASE=http://localhost:5173/tiandao-heroes/ node scripts/liangshan-check.cjs
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1050,height:560},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto((process.env.BASE||'http://127.0.0.1:5173/tiandao-heroes/')+'?test&canvas');
  await page.waitForSelector('#start:enabled',{timeout:60000});
  await page.tap('#start');
  await page.waitForSelector('#welcome',{state:'hidden'});
  assert.equal(await page.innerText('#site-name'),'梁山泊');
  const samples=[];
  for(const [name,winter] of [['snow',true],['spring',false],['return',true]]){
   const sample=await page.evaluate(async winter=>{
    const {scene,world}=window.__game;
    const {RULES}=await import('./src/data/rules.ts');
    const before=JSON.stringify(world.tiles);
    world.state.tick=winter?0:20*RULES.dayTicks;
    scene.refreshTerrain();scene.refreshBuildings();scene.zoomAt(.88);
    scene.cameras.main.centerOn(2112,1008);
    const ctx=scene.textures.get('ground').getSourceImage().getContext('2d');
    return {winter:world.date.winter,unchanged:before===JSON.stringify(world.tiles),
     pixels:Array.from(ctx.getImageData(2090,1050,60,30).data)};
   },winter);
   assert.equal(sample.winter,winter);
   assert.ok(sample.unchanged);
   samples.push(sample.pixels);
   await page.waitForTimeout(350);
   await page.screenshot({path:path.join(process.env.OUT||'/tmp','liangshan-'+name+'.png')});
  }
  assert.notDeepEqual(samples[0],samples[1]);
  assert.deepEqual(samples[0],samples[2]);
  assert.deepEqual(errors,[]);
  console.log('PASS Liangshan winter, spring, winter redraw and terrain integrity');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
