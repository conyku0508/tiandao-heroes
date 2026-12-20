import {activity,sounds} from '../systems/activity';
import {definitions} from '../data/rules';
import type {World,Hero} from '../systems/world';
import type {FortressScene} from './FortressScene';
import {drawHeroPortraits} from './HeroPortrait';

export function profile(h:Hero,world:World){
 const d=world.people[h.id];
 const skills=[['臂力',d.strength],['技能',d.skill],['智力',d.intelligence],['體力',Math.floor(h.stamina)]] as const;
 return `<div class="profile"><canvas width="252" height="252" data-portrait="${h.id}" aria-label="${d.name}"></canvas>
 <div><b>${d.name}</b> <small>${d.profession} ${d.rank??""} ${d.reference??(d.provisional?"· 暫定":"")}</small>
 ${skills.map(([key,value])=>`<div class="skill">${key}<i><u style="width:${value}%"></u></i><strong>${value}</strong></div>`).join('')}</div></div>
 <div class="duty"></div>
 ${world.state.choice?'<div class="virtues">忠義 '+(d.honour??'—')+'　仁愛 '+(d.kindness??'—')+'　勇氣 '+(d.bravery??'—')+'</div>':''}`;
}

export class Officers {
 id=0;
 private last=-1;
 private current?:World;
 private desk=document.getElementById('officer')!;
 private roster=document.getElementById('roster')!;
 constructor(private scene:FortressScene,select:(id:number)=>void){
  this.roster.onclick=e=>{
   const b=(e.target as Element).closest<HTMLButtonElement>('[data-officer]');
   if(b)select(Number(b.dataset.officer));
  };

 }
 update(world:World){
  if(this.current!==world||this.roster.childElementCount!==world.people.length){
   this.id=0;this.last=-1;this.current=world;
  this.roster.innerHTML=world.people.map((d,i)=>`<button data-officer="${i}" aria-label="${d.name}"><canvas width="108" height="108" data-portrait="${i}"></canvas><span>${d.name}</span></button>`).join('');
   drawHeroPortraits(this.roster,this.scene);
   const filter=document.querySelector<HTMLSelectElement>('#jobs')!;
   filter.replaceChildren(new Option('全職',''),...Array.from(new Set(world.people.map(d=>d.profession))).sort().map(v=>new Option(v,v)));
   filter.onchange=()=>{
    for(const b of Array.from(this.roster.querySelectorAll<HTMLButtonElement>('button'))){
     b.hidden=!!filter.value&&world.people[Number(b.dataset.officer)].profession!==filter.value;
    }
    this.roster.scrollLeft=0;
   };
   this.roster.scrollLeft=0;
  }
  const h=world.state.heroes.find(h=>h.id===this.id)!;
  if(this.last!==this.id){
   this.desk.querySelector('.record')!.innerHTML=profile(h,world);
   drawHeroPortraits(this.desk,this.scene);
   this.last=this.id;
  }
  for(const b of Array.from(this.roster.querySelectorAll('button'))){
   const id=Number(b.dataset.officer);
   b.classList.toggle('chosen',id===this.id);
   b.classList.toggle('busy',world.state.heroes.some(a=>a.id===id&&(a.target!==null||!!a.field)));
  }
  const work=world.state.buildings.find(b=>b.id===h.target);
  for(const node of Array.from(document.querySelectorAll<HTMLElement>('.profile'))){
   const d=world.people[h.id];
   node.querySelectorAll<HTMLElement>('.skill').forEach((el,i)=>{
    const value=[d.strength,d.skill,d.intelligence,Math.floor(h.stamina)][i];
    el.querySelector('strong')!.textContent=String(value);
    el.querySelector('u')!.style.width=value+'%';
   });
   const job=activity(world,h);
   const verb=h.recovery?h.status:job==='idle'||h.path.length?h.status:sounds[job];
   node.parentElement!.querySelector<HTMLElement>('.duty')!.textContent=verb+(work?' · '+definitions[work.kind].name:'')+'　('+h.x+', '+h.y+')';

  }
 }
}
