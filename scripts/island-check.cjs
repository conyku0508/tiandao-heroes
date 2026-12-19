const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 for(const [width,height] of [[1440,900],[844,390]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:5173/tiandao-heroes/?test&canvas&legacy5');
  await p.click('#start',{timeout:25000});
  await p.waitForFunction(()=>getComputedStyle(document.querySelector('#notice')).opacity==='0');
  await p.screenshot({path:'/workspace/island-'+width+'.png'});
  assert.equal(await p.evaluate(()=>window.__game.world.state.mapVersion),5);
  if(width===1440){
   await p.evaluate(()=>{const s=window.__game.scene;s.cameras.main.setZoom(.58).centerOn(2048,1050)});
   await p.waitForTimeout(400);await p.screenshot({path:"/workspace/island-overview.png"});
   await p.click("#center");await p.waitForTimeout(350);
  }
  await p.tap('[data-action="build"]');
  await p.tap('[data-kind="farmland"]');
  await p.waitForFunction(()=>window.__game.scene.plots.commandBuffer.length>100);
  await p.screenshot({path:'/workspace/sites-'+width+'.png'});
  const point=await p.evaluate(()=>{const c=window.__game.scene.cameras.main,o=c.getWorldPoint(0,0);return [(2048-32*9-o.x)*c.zoom,(96+16*59-o.y)*c.zoom]});
  await p.touchscreen.tap(...point);
  assert.equal(await p.locator("#confirm-build").isEnabled({timeout:3000}),true);
  await p.tap("#confirm-build",{timeout:5000});
  assert.equal(await p.evaluate(()=>window.__game.world.at(25,34)?.kind),"farmland");
  assert.deepEqual(errors,[]);
  await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
