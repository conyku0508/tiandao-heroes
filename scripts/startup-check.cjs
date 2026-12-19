const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {World}=require('../src/systems/world.ts');

async function manual(p,value){
 return p.evaluate(stored=>new Promise((resolve,reject)=>{
  const open=indexedDB.open('tiandao-heroes');
  open.onsuccess=()=>{
   const db=open.result,tx=db.transaction('saves','readwrite'),store=tx.objectStore('saves');
   if(stored)store.put(stored,'manual');
   const read=store.get('manual');
   tx.oncomplete=()=>{db.close();resolve(read.result)};
   tx.onabort=()=>reject(tx.error);
  };
 }),value);
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const page=await b.newPage({viewport:{width:844,height:360},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  const delay=/\/island\.(webp|png)$/;
  let stalled=0;
  await page.route(delay,()=>{stalled++});
  await page.goto('http://127.0.0.1:4173/tiandao-heroes/');
  await page.waitForFunction(()=>!document.querySelector('#start').disabled);
  assert.equal(stalled,0);
  await page.tap('#continue');
  await page.getByText('尚未儲存進度').waitFor();
  const old=new World().state;
  await manual(page,old);
  await page.tap('#continue');
  await page.waitForFunction(()=>!document.querySelector('#continue').disabled&&document.querySelector('#startup').textContent.includes('無法載入'));
  assert.equal(stalled,2);
  assert.ok(await page.isEnabled('#start'));
  assert.deepEqual(await manual(page),old);
  console.log('PASS legacy timeout restores actions and preserves original slot');
  await page.unroute(delay);
  await page.tap('#continue');
  await page.waitForSelector('#welcome',{state:'hidden'});
  assert.equal(await page.innerText('#site-name'),'青嶺寨');
  assert.equal(await page.locator('#roster button').count(),8);
  assert.deepEqual(errors,[]);
  console.log('PASS successful retry loads old world');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
