// Exercise the bundled site without the development-only game state hook.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:844,height:360},deviceScaleFactor:2,hasTouch:true});
  const errors=[],atlases=new Set();
  await p.route(/\.(webp|png)$/,route=>{atlases.add(route.request().url());return route.abort()});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',res=>{
   if(res.status()>=400)errors.push(res.url()+' '+res.status());
   if(res.url().endsWith('.webp')||res.url().endsWith('.png'))atlases.add(res.url());
  });
  await p.goto('http://127.0.0.1:4173/tiandao-heroes/');
  await p.waitForFunction(()=>!document.querySelector('#start').disabled);
  assert.ok(await p.evaluate(()=>!window.__game));
  assert.equal(atlases.size,0);
  const shot=async name=>{await p.waitForTimeout(450);await p.screenshot({path:'/workspace/marsh-'+name+'.png'})};
  await shot('opening');
  await p.tap('#start');
  assert.equal(await p.locator('#site-name').textContent(),'梁山泊');
  assert.equal(await p.locator('#game canvas').getAttribute('width'),'1688');
  await shot('winter');
  await p.tap('#grid');await shot('clean');
  await p.tap('[data-officer="5"]');
  assert.match(await p.locator('#panel').innerText(),/吳用/);
  await shot('officer');
  await p.tap('[data-action="overview"]');
  await p.locator('.report-tabs button').last().tap();
  assert.match(await p.locator('.report-body').innerText(),/137/);
  await shot('intro');
  await p.tap('[data-action=save]');
  await p.waitForFunction(()=>document.querySelector('#notice').textContent.includes('已儲存'));
  await p.reload();await p.tap('#continue');await p.waitForSelector('#welcome',{state:'hidden'});
  assert.equal(await p.locator('#roster button').count(),11);
  await p.reload();await p.locator('#periods button').first().tap();
  await p.locator('#leaders button').last().tap();
  await p.tap('#start');await shot('spring');
  assert.equal(await p.locator('#site-name').textContent(),'少華山');
  assert.deepEqual(errors,[]);
  console.log('PASS without external images, 2x landscape, chapter switch, Wu Yong, report and save');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
