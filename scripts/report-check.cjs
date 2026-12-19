const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  for(const [width,height] of [[844,360],[568,320],[1440,900]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:true});
   p.setDefaultTimeout(25000);
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   const shot=async name=>{await p.waitForTimeout(250);await p.screenshot({path:'/workspace/'+name+'-'+width+'.png'})};
   const report=()=>p.tap('[data-action=overview]');
   const tab=i=>p.locator('.report-tabs button').nth(i).tap();
   await p.goto('http://127.0.0.1:5173/tiandao-heroes/?test&canvas&legacy5');
   await p.tap('#start');
   assert.equal(await p.evaluate(()=>window.__game.scene.grid),false);
   await report();
   assert.match(await p.innerText('.report-body'),/240 \/ 2000/);
   await shot('population');
   await p.tap('#tax-up');
   assert.equal(await p.evaluate(()=>window.__game.world.state.tax),20);
   await tab(1);
   assert.equal(await p.locator('.terrain-legend b').count(),6);
   await shot('terrain');
   await p.tap('[data-site=fishery]');
   assert.equal(await p.evaluate(()=>window.__game.scene.preview),'fishery');
   await p.tap('.close');
   await report();
   await tab(3);
   await p.tap('.close');
   assert.equal(await p.isVisible('#panel'),false);
   await report();
   await tab(2);
   await shot('development');
   await p.locator('.ledger-row').filter({hasText:'耕地'}).first().tap();
   assert.match(await p.innerText('#building-live'),/住民 120[\s\S]+肥沃/);
   await shot('farm');
   if(width===844){
    // Seed the isolated browser profile with a pre-migration save.
    const slot=(key,replacement)=>p.evaluate(async({key,replacement})=>{
     await window.__game.save();
     const old=structuredClone(window.__game.world.state);
     old.ruleset='prototype-2';old.population=601;
     old.buildings.forEach(b=>delete b.residents);
     return new Promise((resolve,reject)=>{
      const open=indexedDB.open('tiandao-heroes');
      open.onsuccess=()=>{
       const db=open.result,tx=db.transaction('saves','readwrite'),store=tx.objectStore('saves');
       if(replacement)store.put(old,key);
       const r=store.get(key);
       tx.oncomplete=()=>{db.close();resolve(r.result)};
       tx.onabort=()=>reject(tx.error);
      };
     });
    },{key,replacement});
    const original=await slot('manual',true);
    await p.reload();
    await p.tap('#continue');
    await p.waitForFunction(()=>window.__game.world.state.population===601);
    assert.deepEqual(await p.evaluate(()=>window.__game.world.state.buildings.filter(b=>b.residents).map(b=>b.residents)),[301,300]);
    assert.deepEqual(await slot('before-residents'),original);
    await p.evaluate(()=>window.__game.world.advance(240));
    assert.equal((await slot('manual')).population,603);
    await p.tap('[data-action=load]');
    await p.tap('#backup');
    await p.waitForFunction(()=>window.__game.world.state.population===601);
   }
   assert.deepEqual(errors,[]);
   await p.close();
   console.log(width,'OK');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
