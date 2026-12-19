const {chromium}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  for(const [width,height] of [[844,390],[667,375],[568,320],[1024,768],[1440,900]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:true});
   p.setDefaultTimeout(20000);
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   const tap=async selector=>{
    const visible=await p.locator(selector).evaluate(el=>{
     const r=el.getBoundingClientRect();
     return r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    });
    assert.ok(visible,width+' '+selector+' obscured');
    await p.tap(selector);
   };
   const shot=async name=>{await p.waitForTimeout(380);await p.screenshot({path:'/workspace/'+name+'-'+width+'.png'})};
   await p.goto('http://127.0.0.1:5173/tiandao-heroes/?test&canvas&legacy5');
   await p.waitForFunction(()=>!document.querySelector('#start').disabled);
   await tap('#start');
   await shot('commands');
   await tap('#grid');
   assert.equal(await p.evaluate(()=>window.__game.scene.grid),true);
   await tap('#grid');
   for(let i=0;i<8;i++){
    await tap('[data-officer="'+i+'"]');
    await p.waitForSelector('#hero-assign');
    assert.equal(await p.locator('#panel canvas').getAttribute('data-portrait'),String(i));
    await tap('.close');
   }
   await tap('[data-officer="0"]');
   await shot('profile');
   await tap('#hero-assign');
   await tap('#cancel-order');
   assert.equal(await p.evaluate(()=>window.__game.world.state.heroes[0].target),null);
   await tap('[data-officer="0"]');
   await tap('#hero-build');
   await tap('[data-kind="farmland"]');
   await p.waitForTimeout(200);
   const point=await p.evaluate(()=>{
    const c=window.__game.scene.cameras.main,l=c.getWorldPoint(0,0);
    return [(2048-32*4-l.x)*c.zoom,(96+16*58-l.y)*c.zoom];
   });
   await p.touchscreen.tap(...point);
   await p.waitForFunction(()=>window.__game.scene.ghost.visible);
   await shot('placement');
   await tap('#confirm-build');
   await p.waitForSelector('#building-assign');
   assert.ok(await p.evaluate(()=>{const w=window.__game.world;return w.at(27,31)?.id===w.state.heroes[0].target&&w.state.heroes[0].path.length>0}));
   await tap('.close');
   await tap('[data-officer="0"]');
   await tap('#hero-rest');
   assert.equal(await p.evaluate(()=>window.__game.world.state.heroes[0].target),null);
   await tap('#hero-assign');
   await p.touchscreen.tap(...point);
   await p.waitForSelector('#building-assign');
   assert.ok(await p.evaluate(()=>{const w=window.__game.world;return w.at(27,31)?.id===w.state.heroes[0].target}));
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height);
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
