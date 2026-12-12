import {test} from 'node:test';
import assert from 'node:assert/strict';
import {World,footprint} from '../src/systems/world';
import {validateSave} from '../src/services/save';

test('island keeps a contiguous 16x16 clearing for farm and market layouts',()=>{
 const w=new World();
 assert.equal(w.state.mapVersion,5);
 for(let y=29;y<44;y++)for(let x=25;x<40;x++)
  for(const k of ['farmland','market'] as const)assert.equal(w.canBuild(k,x,y),null);
 assert.ok(w.tiles.filter(t=>!w.canBuild('fishery',t.x,t.y)).length>=10);
});
test('foundations are flat, usable and serviced from all three tiers',()=>{
 const w=new World();
 assert.equal(w.state.buildings.length,6);
 for(const b of w.state.buildings){
  const z=w.tile(b.x,b.y).z;
  for(let j=0;j<footprint(b.kind);j++)for(let i=0;i<footprint(b.kind);i++)
   assert.deepEqual(w.tile(b.x+i,b.y+j),{x:b.x+i,y:b.y+j,z,kind:'plain'});
  if(b.kind==='fishery')assert.ok(w.near(b.x,b.y,'river',2));
  for(const h of w.state.heroes){
   assert.ok(w.walkable(h.x,h.y));
   assert.equal(w.assign([h.id],b.id),null);
  }
 }
 assert.equal(w.build('farmland',37,40),null);
 assert.equal(w.assign([5],w.state.nextId-1),null);
 const h=w.state.heroes[5];
 assert.equal(w.tile(h.x,h.y).z,2);
 assert.equal(w.tiles[h.path.at(-1)!].z,0);
 assert.deepEqual(new World(validateSave(w.state)).tiles,w.tiles);
});
