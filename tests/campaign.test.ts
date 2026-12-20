import test from 'node:test';
import assert from 'node:assert/strict';
import {World} from '../src/systems/world';
import {fresh,guests,order,regions,targets} from '../src/systems/campaign';
import {validateSave} from '../src/services/save';
import {RULES} from '../src/data/rules';
const start=()=>new World(undefined,5,{period:1,leader:'魯智深'});
test('hire, assign and reload, rejecting duplicate or unknown recruits',()=>{
 const w=start(),name=guests(w)[0].name;
 order(w,{type:'hire',name});order(w,{type:'hire',name});
 assert.equal(w.people.length,10);
 assert.equal(w.assign([9],w.at(27,27)!.id),null);
 const read=new World(validateSave(w.state));assert.deepEqual(read.people,w.people);
 assert.deepEqual(read.state,w.state);
 w.state.campaign!.recruits[0]='魯智深';assert.throws(()=>validateSave(w.state));
});
test('goods, upgrades, alms, barracks and daily draft lock',()=>{
 const w=start(),s=w.state;
 order(w,{type:'sell',item:'ships'});assert.equal(s.money,2400);
 order(w,{type:'buy',item:'ships'});assert.equal(s.campaign!.ships,10);
 order(w,{type:'sell',item:'ships'});assert.equal(s.campaign!.ships,0);
 order(w,{type:'alms'});assert.equal(s.satisfaction,90);
 const farm=w.at(27,27)!;order(w,{type:'upgrade',id:farm.id});assert.equal(farm.level,2);
 order(w,{type:'draft'});assert.equal(s.campaign!.soldiers,0);
 for(const kind of ['barracks','training-ground'] as const){
  const t=w.tiles.find(t=>!w.canBuild(kind,t.x,t.y))!;
  w.build(kind,t.x,t.y);s.buildings.at(-1)!.progress=1;
 }
 order(w,{type:'draft'});order(w,{type:'draft'});assert.equal(s.campaign!.soldiers,48);
 order(w,{type:'train'});assert.equal(s.campaign!.morale,55);
 assert.deepEqual(validateSave(s),s);
});
test('treaties block assaults, combat saves resume the same round, final hit requires melee',()=>{
 const w=start(),s=w.state;
 const region=regions.indexOf('遼');
 for(const type of ['visit','visit','ally'] as const)order(w,{type,region});
 const c=s.campaign!;c.soldiers=100;c.horses=100;c.ships=100;
 const march={type:'march',target:targets[0],id:0,raid:false} as const;
 order(w,march);assert.ok(!s.campaign!.battle);
 w.advance(90*RULES.dayTicks);order(w,march);
 assert.equal(c.battle?.round,1);
 const tick=s.tick;w.advance(10);assert.equal(s.tick,tick);
 const resume=new World(validateSave(s));
 for(const a of [w,resume]){
  order(a,{type:'fight',move:'連續射擊'});
  order(a,{type:'fight',move:'果斷突擊'});
  assert.ok(a.state.campaign?.occupied.includes(targets[0]));
 }
 assert.deepEqual(resume.state,s);
});
test('Tokyo needs mandate, retreat is persistent and victory closes campaign',()=>{
 const w=start(),s=w.state;const c=fresh();s.campaign=c;c.soldiers=500;c.ships=500;c.horses=500;s.weapons=500;
 const cmd={type:'march',target:'東京',raid:false,id:0} as const;
 order(w,cmd);assert.equal(c.battle,undefined);s.fame=1000;
 order(w,cmd);order(w,{type:'fight',move:'撤退'});assert.ok(!validateSave(s).campaign!.battle);
 order(w,cmd);
 for(let i=0;i<3;i++)order(w,{type:'fight',move:'果斷突擊'});
 assert.ok(validateSave(s).campaign!.won);
});
import {chapters,roster} from '../src/data/chapters';
import {hasFigure} from '../src/view/FullFigure';
test('new atlas covers every opening chief plus both full mountain parties',()=>{
 for(const chapter of chapters)for(const o of chapter.options)assert.ok(hasFigure(o.chief.name),o.chief.name);
 for(const leader of ['魯智深','晁蓋'])for(const p of roster({period:1,leader}))assert.ok(hasFigure(p.name),p.name);
});
