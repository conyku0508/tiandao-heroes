// Run against Vite dev with node scripts/living-check.cjs.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:773,height:328},hasTouch:true,deviceScaleFactor:1.5});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(20000);
  await p.goto((process.env.BASE||'http://127.0.0.1:5173/tiandao-heroes/')+'?test&canvas');
  await p.waitForFunction(()=>!document.querySelector('#start').disabled);
  const check=async selector=>{
   const over=await p.locator(selector).evaluate(el=>[el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth]);
   assert.ok(over.every(v=>v<=1),selector+' overflow '+over+' at '+p.viewportSize().width);
  };
  const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+name+'.png'})};
  await check('#welcome');
  await p.locator('#leaders button').nth(1).tap();
  await p.tap('#start');
  await p.waitForFunction(()=>__game.audio.track?.currentTime>0&&__game.audio.ctx.state==='running');
  for(const [width,height] of [[568,320],[740,300],[773,328],[844,390]]){
   await p.setViewportSize({width,height});
   for(const action of ['hero','build','load','heroes','help','sound','overview']){
    await p.tap(action==='hero'?'[data-officer="0"]':'[data-action='+action+']');
    if(action==='help')await p.locator('#council aside button').filter({hasText:'說明'}).tap();
    await check('#panel');
    if(width===773)await shot('living-'+action);
    if(action==='overview'){
     for(const b of await p.locator('.report-tabs button').all()){
      await b.tap();console.log(width,await b.textContent());await check('.report-body');
     }
    }
    if(action==='heroes'&&width===773){
     await p.tap('[data-worker="0"]');await p.tap('[data-worker="1"]');
     await p.tap('#assign-workers');
     await p.evaluate(()=>__game.scene.onSelect(27,27,null));
     assert.equal(await p.evaluate(()=>__game.world.state.heroes.filter(h=>h.target===__game.world.at(27,27).id).length),2);
     await check('#panel');
    }
    await p.tap('.close');
   }
   console.log('landscape',width,height,'ok');
  }
  await p.tap('[data-action=sound]');
  for(const tab of await p.locator('[data-tab]').all()){
   await tab.tap();
   for(const btn of await p.locator('[data-sound]').all()){
    await btn.tap();assert.equal(await btn.getAttribute('aria-pressed'),'false');
    await btn.tap();assert.equal(await btn.getAttribute('aria-pressed'),'true');
   }
  }
  await p.tap('[data-tab="0"]');await p.tap('[data-sound=rain]');
  await p.tap('[data-sound=music]');assert.equal(await p.evaluate(()=>__game.audio.track.paused),true);
  await p.tap('.close');
  await p.tap('[data-officer="0"]');await p.tap('#hero-hunt');
  const [x,y]=await p.evaluate(async()=>{
   const {beast}=await import("./src/systems/duties.ts");
   const {scene,world}=__game;
   const t=world.tiles.filter(t=>t.kind==='forest'&&t.z===0&&beast(world,t.y*64+t.x)==='狼').sort((a,b)=>Math.hypot(a.x-30,a.y-28)-Math.hypot(b.x-30,b.y-28))[0];
   scene.cameras.main.centerOn((t.x-t.y)*32+2048,(t.x+t.y-t.z)*16+96);
   return [t.x,t.y];
  });
  await p.waitForTimeout(300);await p.touchscreen.tap(422,195);
  assert.equal(await p.evaluate(()=>__game.world.state.heroes[0].field?.tile),64*y+x);
  await p.tap('[data-speed="1"]');
  await p.waitForFunction(()=>__game.world.state.heroes[0].field?.progress>5);
  await p.tap('[data-speed="0"]');
  const snap=()=>p.evaluate(()=>__game.scene.textures.get(__game.scene.heroes[0].texture.key).getSourceImage().toDataURL());
  const a=await snap();await p.waitForTimeout(330);assert.equal(await snap(),a);
  await shot('living-hunt');
  await p.tap('[data-speed="2"]');await p.waitForTimeout(360);assert.notEqual(await snap(),a);
  await p.waitForFunction(()=>__game.world.state.heroes[0].field?.progress>=75);
  await shot('living-wolf');
  await p.tap('[data-speed="4"]');
  await p.waitForFunction(()=>!__game.world.state.heroes[0].field);
  await p.tap('[data-speed="0"]');
  assert.ok(await p.evaluate(()=>__game.world.state.food>1600&&__game.world.state.fame===1));
  await p.reload();await p.tap('#start');
  assert.deepEqual(await p.evaluate(()=>['music','rain','wind'].map(k=>__game.audio.enabled(k))),[false,false,true]);
  assert.deepEqual(errors,[]);
  console.log('PASS motion, work, touch hunting, audio playback and 17 persistent controls');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
