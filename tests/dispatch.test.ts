import test from 'node:test';
import assert from 'node:assert/strict';
import {World,footprint} from '../src/systems/world';

test('batch paths reach an entrance without crossing blocked cells or wrapping rows',()=>{
 const w=new World(undefined,5,{period:1,leader:'魯智深'});
 const t=w.tiles.find(t=>t.x>45&&t.y>40&&!w.canBuild('market',t.x,t.y))!;
 w.build('market',t.x,t.y);
 const b=w.state.buildings.at(-1)!,n=footprint(b.kind);
 assert.equal(w.assign(w.state.heroes.map(h=>h.id),b.id),null);
 for(const h of w.state.heroes){
  assert.equal(h.target,b.id);
  let prev=w.tile(h.x,h.y);
  for(const i of h.path){
   const tile=w.tiles[i];
   assert.ok(w.walkable(tile.x,tile.y));
   assert.equal(Math.abs(prev.x-tile.x)+Math.abs(prev.y-tile.y),1);
   assert.ok(Math.abs(prev.z-tile.z)<=1);
   prev=tile;
  }
  const gap=(x:number,start:number)=>Math.max(0,start-x,x-start-n+1);
  assert.equal(gap(prev.x,b.x)+gap(prev.y,b.y),1);
 }
});
