import test from 'node:test';
import assert from 'node:assert/strict';
import {attributes,assessment} from '../src/data/people';
import {catalogue} from '../src/data/chapters';
import {evidence} from '../src/data/evidence';
import {World} from '../src/systems/world';
import {validateSave} from '../src/services/save';
import {fresh} from '../src/systems/campaign';

test('350 complete assessments preserve each sourced field',()=>{
 const all=catalogue();
 assert.equal(all.length,350);
 for(const p of all){
  const known=evidence(p.name),a=assessment(p.name);
  assert.ok(a.reason);
  assert.equal(a.estimated.some(Boolean),!!p.provisional,p.name);
  attributes.forEach((k,i)=>{
   assert.ok(Number.isInteger(p[k])&&p[k]!>0&&p[k]!<=100,p.name+k);
   if(k in known){assert.equal(known[k],p[k]);assert.equal(a.estimated[i],false)}
  });
 }
 assert.deepEqual(assessment('燕青').estimated,[false,false,false,true,false,false,false]);
 assert.equal(new Set(all.map(p=>attributes.map(k=>p[k]).join())).size,350);
});

test('v14 migration limits current stamina and battle energy only on copied save',()=>{
 const w=new World(undefined,5,{leader:'宋江',period:2}),s=w.state;
 s.ruleset='prototype-3';
 s.campaign=fresh();s.campaign.soldiers=100;
 const h=s.heroes[2];h.stamina=90;
 Object.assign(s.campaign,{battle:{target:'燕京',id:2,raid:false,round:4,enemy:23,range:2,reserve:8,energy:90}});
 const copy=validateSave(s);
 assert.equal(copy.heroes[2].stamina,68);
 assert.equal(copy.campaign?.battle?.units[0].reserve,8);
 assert.equal(s.heroes[2].stamina,90);
 assert.deepEqual(validateSave(copy),copy);
});

test('farm work trains strength and rank without mutating the shared catalogue',()=>{
 const w=new World(undefined,5,{leader:'宋江',period:2});
 const h=w.state.heroes[0],p=w.people[0],before=p.strength;
 const b=w.state.buildings.find(b=>b.kind==='farmland')!;
 h.target=b.id;
 h.practice={strength:2399,rank:4799};
 w.step();
 assert.equal(p.strength,before+1);
 assert.equal(p.rank,4);
 assert.equal(catalogue()[0].strength,before);
 const restored=new World(validateSave(w.state));
 assert.deepEqual(restored.people,w.people);
 h.practice.skill=-1;
 assert.throws(()=>validateSave(w.state));
});
