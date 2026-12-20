import {RULES} from '../data/rules';
import type {Person} from '../data/chapters';
import type {Hero} from './world';

const skills=['strength','skill','intelligence','rank'] as const;
type Skill=typeof skills[number];
export type Practice=Partial<Record<Skill,number>>;
// Balance estimates. Store worked ticks, never mutate a shared roster entry.
const interval={strength:10,skill:10,intelligence:10,rank:20};
const step=(k:Skill)=>interval[k]*RULES.dayTicks;
const cap=(k:Skill)=>k==='rank'?5:100;
export function trained(base:Person,h?:Hero){
 const person={...base};
 for(const k of skills){
  const ticks=h?.practice?.[k]??0;
  if(ticks)person[k]=Math.min(cap(k),(base[k]??1)+Math.floor(ticks/step(k)));
 }
 return person;
}
export function practice(person:Person,h:Hero,k:Skill){
 if((person[k]??1)>=cap(k))return false;
 const record=h.practice??={};
 const ticks=record[k]=(record[k]??0)+1;
 if(ticks%step(k))return false;
 person[k]=(person[k]??1)+1;
 return true;
}
export function validPractice(p:Practice|undefined){
 if(p===undefined)return true;
 return !!p&&typeof p==='object'&&!Array.isArray(p)&&Object.entries(p).every(([key,n])=>{
  const k=key as Skill;
  return skills.includes(k)&&Number.isSafeInteger(n)&&n>=0&&n<=step(k)*cap(k);
 });
}
