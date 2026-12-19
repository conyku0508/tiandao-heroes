import {chapters,type Choice} from '../data/chapters';

export function chapterMenu(root:HTMLElement,initial:Choice){
 root.style.setProperty('--leaders','url("'+import.meta.env.BASE_URL+'assets/chiefs.'+(import.meta.env.PROD?'webp':'png')+'")');
 const period=root.querySelector<HTMLElement>('#periods')!;
 const options=root.querySelector<HTMLElement>('#leaders')!;
 const bio=root.querySelector<HTMLElement>('#biography')!;
 const choice={...initial};
 function selectLeader(i:number){
  const chapter=chapters[choice.period];
  const {chief:d,team,region,base,limited}=chapter.options[i];
  choice.leader=d.name;
  Array.from(options.children).forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
  const detail=limited?'本版僅首領一人，未加入其他據點與部屬':!base?'流浪開局簡化為獨自立寨':team.length>10?'天罡地煞一百零八人齊聚':team.join('、');
  bio.innerHTML='<div><b>'+d.alias+'　'+d.name+'</b>　'+d.profession+' '+d.rank+
   (d.second?' · '+d.second:'')+'</div><div>'+region+' · '+(base||'流浪')+'　共 '+(team.length+1)+' 人</div>'+
   '<div class="seven">'+['臂力','技能','智力','體力','忠義','仁愛','勇氣'].map((v,j)=>'<span>'+v+'<strong>'+[d.strength,d.skill,d.intelligence,d.health,d.honour,d.kindness,d.bravery][j]+'</strong></span>').join('')+'</div><p>'+detail+'</p>';
 }
 function selectPeriod(n:number){
  choice.period=n;
  Array.from(period.children).forEach((el,j)=>el.setAttribute('aria-pressed',String(j===n)));
  options.replaceChildren();
  for(const [i,{chief}] of chapters[n].options.entries()){
   const button=document.createElement('button'),cell=chief.portrait!;
   button.innerHTML='<i style="background-position:'+cell%4*100/3+'% '+Math.floor(cell/4)*100/3+'%"></i>'+chief.name;
   button.onclick=()=>selectLeader(i);
   options.append(button);
  }
  selectLeader(Math.max(0,chapters[n].options.findIndex(o=>o.chief.name===choice.leader)));
 }
 chapters.forEach((ch,i)=>{
  const btn=document.createElement('button');
  btn.innerHTML=ch.year+'年 '+ch.month+'月<span> · '+ch.title+'</span>';
  btn.onclick=()=>selectPeriod(i);
  period.append(btn);
 });
 selectPeriod(choice.period);
 return choice;
}
