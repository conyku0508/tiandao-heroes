// Vite dev only. Exercise the same character compositor used in the game.
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:1000,height:830}});
  await p.goto((process.env.BASE||'http://127.0.0.1:5173/tiandao-heroes/')+'?test&canvas');
  await p.waitForFunction(()=>window.__game?.scene.marker,undefined,{timeout:60000});
  console.log(await p.evaluate(async()=>{
   const {scene,game}=__game;
   game.loop.sleep();
   const {figures,loadFigures,ready}=await import('./src/view/FullFigure.ts');
   const {perform}=await import('./src/view/Performance.ts');
   const {names}=await import('./src/data/people.ts');
   const poses=['idle','walk','boat','clear','farm','build','forge','fish','trade','drink','write','train','hunt','fight','duel','shoot','magic','fire','rock','heal'];
   const jobs='待命 行進 渡河 整地 開墾 營造 鍛造 捕魚 市集 酒館 議事 操練 狩獵 搏獸 近戰 射擊 妖術 放火 落石 療傷'.split(' ');
   await loadFigures(scene,names);
   const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
   canvas.width=104;canvas.height=60;
   for(const n of names){
    if(!ready(scene,n))throw Error(n);
    for(const pose of poses){
     c.setTransform(1,0,0,1,32,52);c.clearRect(-32,-52,104,60);
     perform(scene,c,n,pose,5);
    }
   }
   const sheet=document.createElement('div');
   sheet.style='position:fixed;inset:0;display:grid;grid-template-columns:repeat(4,1fr);background:#12373c;gap:2px;padding:8px;z-index:99999';
   document.body.append(sheet);
   poses.forEach((pose,i)=>{
    const n=figures[(i*17+1)%350];
    const card=document.createElement('div');
    card.style='text-align:center;background:#f7edcf;color:#3f2d1f;font:18px serif';
    const art=document.createElement('canvas');art.width=480;art.height=256;
    art.style='display:block;width:240px;margin:auto';
    const pen=art.getContext('2d');pen.scale(4,4);pen.translate(i<2?60:42,56);
    perform(scene,pen,n,pose,5);
    card.append(art,n+'　·　'+jobs[i]);sheet.append(card);
   });
   return names.length*poses.length;
  }));
  await p.screenshot({path:process.argv[2]||'/tmp/actions.png'});
 }finally{await browser.close()}
})();
