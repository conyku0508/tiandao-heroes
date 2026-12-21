import assert from 'node:assert/strict';
import test from 'node:test';
import {World} from '../src/systems/world';
import {order,fresh} from '../src/systems/campaign';
import {capture,fort,type Task} from '../src/systems/envoys';
import {roads,appeal} from '../src/systems/roads';
import {validateSave} from '../src/services/save';
import {RULES} from '../src/data/rules';
import {distribute} from '../src/systems/units';

const D=RULES.dayTicks;
function start(){
 const w=new World(undefined,5,{period:2,leader:'宋江'});
 w.state.campaign=fresh();
 return w;
}
test('all 350 records circulate or belong to the player, no invitation en route, rejection and acceptance after meeting',()=>{
 const w=start(),s=w.state,r=roads(w);
 const before={...r.locations};
 assert.equal(w.people.length+Object.keys(before).length,350);
 w.step();
 assert.notDeepEqual(before,r.locations);
 const v=r.visitors[0];
 assert.ok(v.path.length);
 const cmd={type:'hire',id:0,name:v.name} as const;
 assert.match(order(w,cmd),/抵達/);
 w.advance(50);
 const score=appeal(w,0,v.name);
 s.fame=1000;
 assert.ok(appeal(w,0,v.name)>score);
 order(w,cmd);
 assert.equal(w.people.length,108);
 assert.ok(s.heroes[0].path.length);
 assert.ok(w.assign([0],s.buildings[0].id));
 const copy=new World(validateSave(s));
 for(const game of [w,copy]){
  const a=game.state.heroes[0];
  while(a.path.length)game.step();
  assert.ok(Math.abs(a.x-v.x)+Math.abs(a.y-v.y)<=1);
  game.advance(19);
  assert.equal(game.people.length,108);
 }
 roads(w).random=0;roads(copy).random=1900;
 w.step();copy.step();
 assert.equal(w.people.length,109);
 assert.equal(copy.people.length,108);
 assert.ok(!s.heroes[0].busy&&!copy.state.heroes[0].busy);
 assert.ok(!r.locations[v.name]);
 const again=new World(validateSave(s));
 assert.equal(again.people.at(-1)!.name,v.name);
 s.campaign!.recruits.push(v.name);assert.throws(()=>validateSave(s));
});
test('town diplomacy observes professions, travel, treaties, tangible transfers and surrender',()=>{
 const w=start(),s=w.state,c=s.campaign!,town='燕京',f=fort(w,town);
 const id=w.people.findIndex(p=>p.name==='吳用');
 function dispatch(task:Task){
  const msg=order(w,{type:'send',task,id,town,item:'treasure'});
  assert.match(msg,/出使/);
  assert.equal(s.heroes[id].busy,'出使');
  assert.ok(validateSave(s).campaign!.forts![town].mission);
  w.advance(D-1);roads(w).random=0;w.step();
  assert.equal(s.heroes[id].busy,undefined);
 }
 assert.match(order(w,{type:'send',task:'威壓',id,town,item:'money'}),/需要/);
 dispatch('親善');dispatch('親善');dispatch('結盟');
 assert.match(order(w,{type:'march',target:town,id,raid:false}),/盟期/);
 dispatch('索討');assert.equal(c.treasures,1);assert.equal(f.stock.treasure,1);
 dispatch('解盟');dispatch('挑釁');assert.ok(f.provoked);
 const party=f.staff.slice();assert.ok(party.length);
 dispatch('威壓');
 assert.ok(c.occupied.includes(town));
 for(const n of party)assert.ok(c.recruits.includes(n)&&!roads(w).locations[n]);
 validateSave(s);
});
test('thieves steal, halt production and counterattack, rescue prisoners',()=>{
 const w=start(),s=w.state,c=s.campaign!,town='燕京',f=fort(w,town);
 const id=w.people.findIndex(p=>p.name==='時遷');
 s.heroes[id].missions=4;
 function dispatch(task:Task){
  assert.match(order(w,{type:'send',id,task,town,item:'money'}),/出使/);
  w.advance(D-1);roads(w).random=0;w.step();
 }
 const gold=s.money;
 dispatch('竊盜');assert.equal(s.money,gold+70);
 capture(w,3,town);
 assert.ok(w.assign([3],1));validateSave(s);
 dispatch('營救');assert.equal(s.heroes[3].prison,undefined);
 dispatch('迷魂藥');const stock=f.stock.food;
 w.advance(D);assert.equal(f.stock.food,stock);
 c.soldiers=100;c.ships=100;
 order(w,{type:'march',target:town,id:0,raid:false});
 order(w,{type:'fight',move:'休息'});
 assert.equal(c.battle!.units[0].soldiers,100);
 order(w,{type:'fight',move:'撤退'});
 w.advance(3*D);assert.ok(f.stock.food>stock);
});
test('work to target only and train one party per ground with a save mid-queue',()=>{
 const w=start(),s=w.state,c=s.campaign!;
 order(w,{type:'ideal',id:0,n:7});
 w.advance(D);assert.equal(c.loadouts,undefined);
 w.assign([0],w.at(27,27)!.id);
 w.advance(3*D);assert.equal(c.loadouts![0].soldiers,7);
 assert.equal(c.soldiers,0);
 w.rest(0);
 const t=w.tiles.find(t=>!w.canBuild('training-ground',t.x,t.y))!;
 w.build('training-ground',t.x,t.y);s.buildings.at(-1)!.progress=1;
 c.soldiers=40;
 order(w,{type:'equip',team:distribute(s,[0,1])});
 for(const id of [0,1])order(w,{type:'train',id,arm:'水兵'});
 for(let n=0;n<D&&!c.drills![0].elapsed;n++)w.step();
 assert.equal(c.drills![0].elapsed,1);
 const resumed=new World(validateSave(s));
 for(const game of [w,resumed]){
  game.advance(D);
  assert.equal(game.state.campaign!.drills!.length,1);
  game.advance(D);
  assert.equal(game.state.heroes[1].corps!.水兵,10);
  assert.equal(game.state.heroes[0].corps!.morale,55);
 }
 assert.deepEqual(resumed.state,s);
});
test('migrate v16 and reject broken visitor and mission links',()=>{
 const w=start(),s=w.state;
 s.ruleset='prototype-5';
 const copy=validateSave(s);
 assert.equal(copy.ruleset,RULES.version);
 w.step();s.ruleset=RULES.version;
 roads(w).visitors[0].agent=999;
 assert.throws(()=>validateSave(s));
});
