const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 for(const [width,height,ratio] of [[844,390,1],[568,320,1],[896,414,2],[1440,900,1]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,deviceScaleFactor:ratio});
  p.setDefaultTimeout(30000);
  const errors=[];
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  p.on('console',msg=>{if(msg.type()==='error')console.log(msg.text().slice(0,90))});
  const shot=async n=>{await p.waitForTimeout(450);await p.screenshot({path:'/workspace/v8-'+n+'-'+width+'.png'})};
  await p.goto('http://127.0.0.1:5173/tiandao-heroes/?test&canvas');
  await p.waitForFunction(()=>!document.querySelector('#start').disabled);
  await shot('opening');
  const summer=width===568||ratio===2;
  if(summer){
   await p.locator('#periods button').first().tap();
   await p.locator('#leaders button').last().tap();
  }
  if(width===1440)await p.locator('#periods button').last().tap();
  await p.tap('#start');await shot('map');
  assert.equal(await p.evaluate(()=>window.__game.world.people.length),summer?4:width===1440?108:11);
  await p.tap('[data-officer="0"]');await shot('hero');
  await p.tap('#hero-build');await p.tap('[data-kind=farmland]');await shot('plot');
  if(width===844||width===896){
   await p.tap('#center');await p.waitForTimeout(260);
   const [x,y,tx,ty]=await p.evaluate(()=>{
    const {world,scene}=window.__game,c=scene.cameras.main;
    const origin=c.getWorldPoint(0,0),scale=c.zoom*innerWidth/c.width;
    for(const t of world.tiles){
     const {x,y,z}=t,px=((x-y)*32+2048-origin.x)*scale,py=((x+y-z)*16+96-origin.y)*scale;
     if(px<90||px>innerWidth*.49||py<110||py>innerHeight-100||world.canBuild('farmland',x,y))continue;
     if(document.elementFromPoint(px,py)===document.querySelector('#game canvas'))return [px,py,x,y];
    }
    throw Error('No visible farmland site');
   });
   await p.touchscreen.tap(x,y);
   await p.tap('#confirm-build');
   assert.equal(await p.evaluate(([x,y])=>window.__game.world.at(x,y)?.id===window.__game.world.state.heroes[0].target,[tx,ty]),true);
   await p.evaluate(()=>window.__game.world.advance(14400));
   await p.waitForTimeout(650);
   assert.equal(await p.evaluate(([x,y])=>window.__game.world.at(x,y)?.progress,[tx,ty]),1);
   assert.equal(await p.evaluate(()=>window.__game.world.state.log.some(line=>line.includes('收成'))),true);
   await shot('built');
  }
  await p.tap('.close');
  await p.tap('[data-action=overview]');await shot('ledger');
  await p.tap('.close');
  const saved=await p.evaluate(async()=>{await window.__game.save();return JSON.stringify(window.__game.world.state)});
  await p.reload();await p.tap('#continue');await p.waitForSelector('#welcome',{state:'hidden'});
  assert.equal(await p.evaluate(()=>window.__game.world.people[0].name),summer?'史進':width===1440?'宋江':'晁蓋');
  assert.equal(await p.evaluate(()=>JSON.stringify(window.__game.world.state)),saved);
  assert.deepEqual(errors,[]);
  console.log(width,'OK');await p.close();
 }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)})
