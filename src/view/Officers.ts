import {heroDefinitions,definitions} from '../data/rules';
import type {World,Hero} from '../systems/world';
import type {FortressScene} from './FortressScene';
import {drawHeroPortraits} from './HeroPortrait';

export function profile(h:Hero){
 const d=heroDefinitions[h.id];
 const skills=[['臂力',d.strength],['技能',d.skill],['智力',d.intelligence],['體力',Math.floor(h.stamina)]] as const;
 return `<div class="profile"><canvas width="140" height="140" data-portrait="${h.id}" aria-label="${d.name}"></canvas>
 <div><b>${d.name}</b> <small>${d.profession}</small>
 ${skills.map(([key,value])=>`<div class="skill">${key}<i><u style="width:${value}%"></u></i><strong>${value}</strong></div>`).join('')}</div></div>
 <div class="duty"></div>`;
}

export class Officers {
 id=0;
 private last=-1;
 private desk=document.getElementById('officer')!;
 private roster=document.getElementById('roster')!;
 constructor(private scene:FortressScene,select:(id:number)=>void){
  this.roster.innerHTML=heroDefinitions.map((d,i)=>`<button data-officer="${i}" aria-label="${d.name}"><canvas width="72" height="72" data-portrait="${i}"></canvas><span>${d.name}</span></button>`).join('');
  this.roster.onclick=e=>{
   const b=(e.target as Element).closest<HTMLButtonElement>('[data-officer]');
   if(b)select(Number(b.dataset.officer));
  };
  drawHeroPortraits(this.roster,scene);
 }
 update(world:World){
  const h=world.state.heroes.find(h=>h.id===this.id)!;
  if(this.last!==this.id){
   this.desk.querySelector('.record')!.innerHTML=profile(h);
   drawHeroPortraits(this.desk,this.scene);
   this.last=this.id;
  }
  for(const b of Array.from(this.roster.querySelectorAll('button'))){
   const id=Number(b.dataset.officer);
   b.classList.toggle('chosen',id===this.id);
   b.classList.toggle('busy',world.state.heroes.some(a=>a.id===id&&a.target!==null));
  }
  const work=world.state.buildings.find(b=>b.id===h.target);
  for(const node of Array.from(document.querySelectorAll<HTMLElement>('.profile'))){
   node.nextElementSibling!.textContent=h.status+(work?' · '+definitions[work.kind].name:'')+'　('+h.x+', '+h.y+')';
   node.querySelector<HTMLElement>('.skill:last-child u')!.style.width=h.stamina+'%';
   node.querySelector('.skill:last-child strong')!.textContent=String(Math.floor(h.stamina));
  }
 }
}
