// Run while vite dev is serving the game. Use the real map renderer for print.
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:768,height:360}});
  p.on('pageerror',console.error);
  await p.goto((process.env.BASE||'http://127.0.0.1:5173/tiandao-heroes/')+'?test&canvas');
  await p.waitForFunction(()=>window.__game?.scene.marker,undefined,{timeout:60000});
  const cards=await p.evaluate(async()=>{
   const {catalogue}=await import('./src/data/chapters.ts');
   const {assessment,attributes}=await import('./src/data/people.ts');
   const {Motion}=await import('./src/view/Motion.ts');
   const {faceKey,costume}=await import('./src/view/Insignia.ts');
   const {scene,game}=__game;
   game.loop.sleep();
   const {loadFigures,ready}=await import('./src/view/FullFigure.ts');
   await loadFigures(scene,catalogue().map(d=>d.name));
   if(!catalogue().every(d=>ready(scene,d.name)))throw Error('missing art');
   const motion=new Motion();
   return catalogue().map(d=>{
    const key=motion.draw(scene,500,faceKey(d.name,d.portrait),'idle',0,false,d.name);
    const pic=document.createElement('canvas');pic.width=120;pic.height=116;
    pic.getContext('2d').drawImage(scene.textures.get(key).getSourceImage(),-4,0,208,120);
    const meta=assessment(d.name);
    const values=attributes.map((k,i)=>d[k]+(meta.estimated[i]?'＊':''));
    return {...costume(d.name),...d,...meta,values,full:key.startsWith('figure-'),img:pic.toDataURL()};
   });
  });
  const html=cards.map((d,i)=>`
  <article><aside><img src="${d.img}"><small>${d.full?'人物繪像':d.serial<=118?d.hat+' · '+d.gear:'職業共用款'}</small></aside>
   <div><label>${String(i+1).padStart(3,'0')}　${d.alias}</label>
    <h2>${d.name} <em>${d.profession}</em></h2>
    <p>${d.bio}</p>
    <footer>臂 ${d.values[0]}　技 ${d.values[1]}　智 ${d.values[2]}　體 ${d.values[3]}<br>
    忠義 ${d.values[4]}　仁愛 ${d.values[5]}　勇氣 ${d.values[6]}<br>
    <b>${d.reference??(d.provisional?d.basis:'青衫攻略')}　${d.reading}</b><br>${d.reason}</footer>
   </div></article>`);
  const pages=[];
  for(let i=0;i<html.length;i+=6)pages.push(`<section>
   <header><div>天導群英錄　／　人物圖鑑　<span>人物評定　V15</span></div><strong>${String(1+i/6).padStart(2,'0')} / ${Math.ceil(html.length/6)}</strong></header>
   <main>${html.slice(i,i+6).join('')}</main>
   <summary>臂力、技能、智力、體力採百分制。數據取自青衫、Poins、Wiki3 及人物截圖。＊為暫定推估，回次供延伸閱讀。<br>
   350 人各有整身圖，工作與交鋒共用本人的造型。圖鑑不代表劇本皆可招募。名冊參照《水滸傳》及維基百科〈水滸傳角色列表〉。</summary>
  </section>`);
  const doc=await b.newPage();
  await doc.setContent(`<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><style>
   @page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;color:#263539;font:14px 'Noto Serif CJK TC',serif}
   section{width:210mm;height:296mm;padding:11mm 10mm;break-after:page;background:#f6f1e5}section:last-child{break-after:auto}
   header{background:#183948;color:#fff6df;border-bottom:4px solid #bd8c45;padding:15px 18px;display:flex;justify-content:space-between;font-size:20px;font-weight:bold}
   header span,strong{font:13px sans-serif;color:#e9cd92}
   main{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:17px 0}
   article{background:#fffdf5;border:1px solid #dbcfb5;border-top:3px solid #af8244;padding:10px 6px;display:flex;align-items:center;height:284px}
   article div{flex:1}aside{width:112px;text-align:center;margin-right:5px}
   img{width:112px;display:block;background:radial-gradient(ellipse,#e8dfc2,transparent 70%)}
   small,label,em{font-size:12px;color:#8b4628}h2{font-size:21px;margin:1px 0}
   em{font-style:normal;font-weight:normal;color:#425c66}p{margin:3px 0;font-size:12px;line-height:17px}
   footer{border-top:1px solid #dccdae;padding-top:7px;font:12px sans-serif;color:#133e49}b{font:10px sans-serif;color:#935333}
   summary{font-size:10px;line-height:18px;border-top:1px solid #ba9456;padding-top:8px}
  </style><body>${pages.join('')}</body></html>`);
  await doc.evaluate(()=>document.fonts.ready);
  await doc.pdf({path:process.argv[2]||'/tmp/Water-Margin.pdf',preferCSSPageSize:true,printBackground:true});
  console.log(cards.length,'records',new Set(cards.map(d=>d.img)).size,'distinct featured sprites');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
