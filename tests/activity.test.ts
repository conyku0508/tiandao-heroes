import {test} from 'node:test';
import assert from 'node:assert/strict';
import {World,index} from '../src/systems/world';
import {activity,weather} from '../src/systems/activity';
import {RULES} from '../src/data/rules';
import {validateSave} from '../src/services/save';

function camp(){return new World(undefined,5,{period:2,leader:'宋江'});}
function grove(w:World){
 const h=w.state.heroes[0];
 return w.tiles.filter(t=>t.kind==='forest'&&!w.at(t.x,t.y)).sort((a,b)=>
  Math.hypot(a.x-h.x,a.y-h.y)-Math.hypot(b.x-h.x,b.y-h.y))[0];
}
function arrive(w:World){
 const h=w.state.heroes[0];
 for(let n=0;h.path.length&&n<300;n++)w.step();
 assert.equal(h.path.length,0);
}
test('forest jobs reserve one tile, restore mid-hunt, reward exactly once',()=>{
 const w=camp(),t=grove(w),h=w.state.heroes[0],food=w.state.food;
 assert.ok(w.fieldOrder(0,'hunt',30,29));
 assert.equal(w.fieldOrder(0,'hunt',t.x,t.y),null);
 assert.ok(w.fieldOrder(1,'clear',t.x,t.y));
 assert.ok(w.canBuild('road',t.x,t.y));
 assert.equal(activity(w,h),'walk');
 arrive(w);
 assert.equal(activity(w,h),'hunt');
 w.state.seed=(199-(index(t.x,t.y)*17+(w.state.tick+120)*13)%100)%100;
 w.advance(72);
 assert.equal(activity(w,h),'fight');
 const next=new World(validateSave(w.state));
 next.advance(48);w.advance(48);
 assert.deepEqual(next.state,w.state);
 assert.ok(w.state.food>food);
 assert.equal(h.field,undefined);
 assert.equal(t.kind,'forest');
 const reward=w.state.food;w.advance(5);
 assert.equal(w.state.food,reward);
});
test('rest and reassignment cancel field orders, clearing persists without changing the seed map',()=>{
 const w=camp(),t=grove(w),h=w.state.heroes[0];
 w.fieldOrder(0,'clear',t.x,t.y);
 const bad=structuredClone(w.state);bad.heroes[0].field!.tile=-1;
 assert.throws(()=>validateSave(bad));
 w.rest(0);assert.equal(h.field,undefined);
 w.fieldOrder(0,'clear',t.x,t.y);
 w.assign([0],w.state.buildings[0].id);assert.equal(h.field,undefined);
 w.fieldOrder(0,'clear',t.x,t.y);arrive(w);
 assert.equal(activity(w,h),'clear');
 w.advance(100);assert.equal(t.kind,'plain');
 const saved=new World(validateSave(w.state));
 assert.equal(saved.tile(t.x,t.y).kind,'plain');
 assert.equal(camp().tile(t.x,t.y).kind,'forest');
 assert.deepEqual(w.state.cleared,[index(t.x,t.y)]);
 assert.throws(()=>validateSave({...w.state,cleared:[4096]}));
});
test('work cues follow actual targets and construction phase, barracks keep partial work',()=>{
 const w=camp(),h=w.state.heroes[0];
 for(const [kind,job] of Object.entries({farmland:'farm',market:'trade',tavern:'drink',fishery:'fish',headquarters:'write',barracks:'forge'})){
  const b=w.state.buildings.find(b=>b.kind===kind)!;
  assert.equal(w.assign([0],b.id),null);arrive(w);w.step();
  assert.equal(activity(w,h),job);
 }
 const b=w.state.buildings.find(b=>b.kind==='barracks')!;
 b.progress=.01;assert.equal(activity(w,h),'clear');
 b.progress=.5;assert.equal(activity(w,h),'build');
 b.progress=1;w.advance(40);
 const saved=new World(validateSave(w.state));
 saved.advance(RULES.dayTicks-41);
 assert.equal(saved.state.weapons,1);
 assert.equal(saved.state.forgeTicks,0);
});
test('weather follows simulation time, including winter',()=>{
 const w=new World(undefined,5,{period:0,leader:'史進'});
 assert.equal(weather(w),'晴');
 w.advance(RULES.dayTicks);assert.equal(weather(w),'雨');
 w.advance(RULES.dayTicks);assert.equal(weather(w),'大風');
 const snow=new World(undefined,5,{period:1,leader:'晁蓋'});
 snow.advance(RULES.dayTicks);assert.equal(weather(snow),'雪');
});

import {catalogue} from '../src/data/chapters';
import {identity} from '../src/data/people';
import {regions,recommended} from '../src/systems/duties';
test('register, geography, profession and ability rankings',()=>{
 const all=catalogue();
 assert.equal(new Set(all.map(d=>d.name)).size,350);
 assert.ok(all.every(d=>identity(d.name).bio));
 assert.equal(all.filter(d=>identity(d.name).gear).length,118);
 assert.equal(Object.keys(regions).length,11);
 assert.equal(Object.values(regions).flatMap(Object.keys).length,41);
 const w=camp(),b=w.at(26,30)!;
 const list=recommended(w,b);
 assert.equal(w.people[list[0].id].profession,'船夫');
 assert.equal(w.people[list[0].id].skill,Math.max(...w.people.filter(d=>d.profession==='船夫').map(d=>d.skill)));
 assert.equal(w.people[recommended(w,{...b,kind:'clinic'})[0].id].profession,'醫生');
});
test('a lost hunt locks orders, persists and releases on the correct day',()=>{
 for(const [doctor,clinic,days] of [[false,false,5],[true,false,2],[false,true,2],[true,true,1]] as const){
  const w=doctor?camp():new World(undefined,5,{period:1,leader:'晁蓋'});
  const h=w.state.heroes[0],t=grove(w);
  if(clinic)Object.assign(w.at(27,27)!,{kind:'clinic',residents:0});
  h.x=t.x;h.y=t.y;h.stamina=16;
  assert.equal(w.fieldOrder(0,'hunt',t.x,t.y),null);
  h.field!.animal='虎';w.state.seed=(100-(index(t.x,t.y)*17+120*13)%100)%100;
  w.advance(120);
  assert.equal(h.recovery?.until,120+days*RULES.dayTicks);
  assert.ok(w.assign([0],1));assert.ok(w.fieldOrder(0,'clear',t.x,t.y));
  const copy=new World(validateSave(w.state));
  copy.advance(days*RULES.dayTicks-1);
  assert.ok(copy.state.heroes[0].recovery);
  copy.step();assert.equal(copy.state.heroes[0].recovery,undefined);
 }
});
