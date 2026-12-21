import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,order,type Move} from '../src/systems/campaign';
import {World} from '../src/systems/world';
import {distribute} from '../src/systems/units';
import {validateSave} from '../src/services/save';

function start(){
 const w=new World(undefined,5,{leader:'宋江',period:2}),s=w.state;
 const c=s.campaign=fresh();
 c.soldiers=120;c.ships=120;c.scrolls=120;s.weapons=90;
 const team=distribute(s,[0,1,2]);
 return {w,s,c,team,cmd:{type:'march',id:0,target:'燕京',team,raid:false} as const};
}
function act(w:World,id:number,move:Move){return order(w,{type:'fight',id,move})}

test('choose freely, save mid-round and refuse a second action or a shared scroll pool',()=>{
 const {w,c,s,cmd}=start();
 order(w,cmd);
 const b=c.battle!;
 assert.ok(b);
 assert.ok(w.assign([2],s.buildings[0].id));
 assert.equal(c.scrolls,0);
 assert.match(act(w,2,'召集士兵'),/道符不足/);
 act(w,2,'道符療傷');
 assert.deepEqual(b.units.map(u=>u.scrolls),[40,40,0]);
 assert.match(act(w,2,'普通射擊'),/已行動/);
 const restored=new World(validateSave(s));
 const bad=structuredClone(s);bad.campaign!.battle!.units[0].id=1;
 assert.throws(()=>validateSave(bad));
 for(const game of [w,restored]){
  const field=game.state.campaign!.battle!;
  act(game,0,'休息');
  assert.equal(field.round,1);
  assert.equal(field.units.reduce((n,u)=>n+u.soldiers,0),120);
  act(game,1,'休息');
  assert.equal(field.round,2);
  assert.ok(field.units.every(u=>!u.acted));
  assert.ok(field.units.reduce((n,u)=>n+u.soldiers,0)<120);
  act(game,1,'撤退');
  assert.equal(game.state.campaign!.scrolls,80);
  assert.equal(game.state.weapons,90);
  assert.equal(game.state.campaign!.ships,120);
 }
 assert.deepEqual(s,restored.state);
});
test('invalid loadouts cost nothing, equipment does not leak between units',()=>{
 const {w,c,s,cmd,team}=start();
 const before=structuredClone(s);
 team[1].weapons=31;order(w,cmd);assert.deepEqual(s,before);
 team[1].weapons=30;team[2].id=0;order(w,cmd);assert.deepEqual(s,before);
 team[2].id=2;team[2].ships=0;c.horses=40;team[1].horses=40;
 order(w,cmd);
 const u=c.battle!.units;
 assert.equal(u[2].soldiers,37);assert.equal(u[0].soldiers,40);
 assert.equal(u[1].range,1);assert.equal(u[0].range,3);
 assert.match(act(w,1,'圍攻'),/兩隊/);
 assert.ok(!u[1].acted);
});

test('optional follow-up leaves the moved squad eligible once, even after reload',()=>{
 const {w,cmd,s}=start();
 order(w,{...cmd,followUp:true});
 act(w,2,'進軍');
 const game=new World(validateSave(s));
 assert.match(act(game,2,'進軍'),/已移動/);
 act(game,0,'休息');
 act(game,2,'普通射擊');
 assert.match(act(game,2,'休息'),/已行動/);
 act(game,1,'休息');
 const b=game.state.campaign!.battle!;
 assert.equal(b.round,2);
 assert.equal(b.units[2].range,2);
 assert.ok(!b.units[2].moved);
 act(game,2,'進軍');assert.equal(b.units[2].range,1);
});
