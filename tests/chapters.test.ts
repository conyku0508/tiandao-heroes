import {test} from 'node:test';
import assert from 'node:assert/strict';
import {World,footprint} from '../src/systems/world';
import {validateSave} from '../src/services/save';
import {chapters,stars} from '../src/data/chapters';

test('17 openings have distinct valid parties, terrain, max stamina and reversible saves',()=>{
 assert.deepEqual(chapters.map(c=>c.options.length),[5,7,5]);
 assert.equal(new Set(stars).size,108);
 for(const [period,c] of chapters.entries())for(const o of c.options){
  const w=new World(undefined,5,{period,leader:o.chief.name});
  assert.equal(w.date?.year,c.year);
  assert.equal(w.people.length,1+o.team.length);
  assert.equal(w.people[0].name,o.chief.name);
  for(const b of w.state.buildings){
   for(let y=b.y;y<b.y+footprint(b.kind);y++)for(let x=b.x;x<b.x+footprint(b.kind);x++){
    assert.equal(w.at(x,y),b);
    assert.equal(w.tile(x,y).kind,b.kind==='bridge'?'river':'plain',o.chief.name+' '+b.kind+' '+x+','+y);
   }
  }
  for(const h of w.state.heroes)assert.ok(w.walkable(h.x,h.y));
  w.advance(10);
  assert.equal(w.state.heroes[0].stamina,o.chief.health);
  assert.deepEqual(new World(validateSave(w.state)).state,w.state);
 }
});
test('Liangshan roster, save validation and time',()=>{
 const w=new World(undefined,5,{period:1,leader:'晁蓋'});
 assert.equal(w.people.length,11);assert.equal(w.facilityLimit,137);
 assert.equal(w.people[10].name,'林沖');assert.equal(w.date?.winter,true);
 assert.throws(()=>validateSave({...w.state,choice:{period:1,leader:'楊志'}}));
 assert.throws(()=>validateSave({...w.state,heroes:w.state.heroes.slice(1)}));
 const s=new World(undefined,5,{period:2,leader:'宋江'});
 assert.equal(s.people.length,108);
 assert.equal(s.assign([0,1],s.at(27,27)!.id),null);
 s.advance(4800);assert.equal(s.date?.winter,false);
 assert.deepEqual(validateSave(s.state),s.state);
});
