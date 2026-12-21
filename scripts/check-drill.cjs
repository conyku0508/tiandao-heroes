// Run with a generated local demo file or the published URL.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:773,height:328},isMobile:true,hasTouch:true,deviceScaleFactor:1.5,ignoreHTTPSErrors:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const path=process.argv[2]||'/tmp/Army.html';
  if(path.startsWith('https:'))await p.goto(path,{timeout:60000});
  else await p.setContent(require('fs').readFileSync(path,'utf8'));
  const tap=name=>p.getByRole('button',{name,exact:true}).tap();
  const pick=p.getByLabel('選擇部隊',{exact:true}),cmd=p.getByLabel('戰術',{exact:true});
  for(const mode of ['yes','no']){
   await tap('後頁');await tap('前頁');await tap('完成');
   await p.getByLabel('移動規則').selectOption(mode);await tap('出陣');
   await pick.selectOption('4');await cmd.selectOption('進軍');
   await p.waitForSelector('.clash canvas[data-actor="公孫勝"]');
   await tap('執行戰術');
   if(mode==='yes'){
    assert.equal(await pick.inputValue(),'4');
    assert.ok(await cmd.locator('option[value="進軍"]').isDisabled());
    await cmd.selectOption('普通射擊');await tap('執行戰術');
   }
   assert.equal(await pick.locator('option:disabled').count(),1);
   for(const id of ['1','0']){
    await pick.selectOption(id);await cmd.selectOption('休息');await tap('執行戰術');
   }
   assert.ok((await p.innerText('section')).includes('2/30'));
   await cmd.selectOption('撤退');await tap('執行戰術');await tap('重配');
  }
  assert.deepEqual(errors,[]);console.log('PASS both movement rules, artwork, third-first selection, full round, withdrawal');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
