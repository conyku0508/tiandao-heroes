import {test} from 'node:test';
import assert from 'node:assert/strict';
import {World,footprint,generateMap} from '../src/systems/world';
import {sites} from '../src/data/maps/basins';
import {catalogue} from '../src/data/chapters';
import {identity} from '../src/data/people';
import {validateSave} from '../src/services/save';

test('all sites support the largest party, level starting plots and save round trips',()=>{
 const forms=new Set<string>();
 assert.equal(sites.length,40);
 for(const {title,limit} of sites){
  const w=new World(undefined,5,{period:2,leader:'宋江'},title);
  assert.equal(w.title,title);
  assert.equal(w.facilityLimit,limit);
  for(const b of w.state.buildings){
   for(let y=b.y;y<b.y+footprint(b.kind);y++)for(let x=b.x;x<b.x+footprint(b.kind);x++){
    assert.equal(w.tile(x,y).kind,b.kind==='bridge'?'river':'plain',title);
    assert.equal(w.tile(x,y).z,w.tile(b.x,b.y).z,title);
   }
  }
  for(const h of w.state.heroes)assert.ok(w.walkable(h.x,h.y),title);
  const plots=w.tiles.filter(t=>t.x%2===0&&t.y%2===0&&!w.canBuild('farmland',t.x,t.y)).length;
  assert.ok(plots>=limit,title+' '+plots);
  if(['梁山泊','清溪','蘇州','芒碣山'].includes(title))console.log(title,plots);
  assert.deepEqual(new World(validateSave(w.state)).tiles,w.tiles);
  forms.add(w.tiles.map(t=>t.kind+t.z).join(''));
 }
 assert.equal(forms.size,40);
});
test('v10 terrain is retained while obsolete companion stamina is capped',()=>{
 const old=new World(undefined,5,{period:2,leader:'宋江'}).state;
 delete old.landscape;
 old.heroes[55].stamina=90;
 const w=new World(validateSave(old));
 assert.equal(w.state.heroes[55].stamina,63);
 assert.deepEqual(w.tiles,generateMap(6,false));
 assert.throws(()=>validateSave({...old,landscape:'失落之城'}));
});
test('biographies and evidence coverage',()=>{
 const all=catalogue();
 assert.equal(all.length,350);
 assert.equal(all.filter(d=>!d.provisional).length,20);
 assert.equal(all.filter(d=>d.reference&&d.provisional).length,19);
 for(const d of all.slice(0,118))assert.ok(identity(d.name).bio.length>=45,d.name);
 assert.equal(all.find(d=>d.name==='扈三娘')?.bravery,79);
 assert.equal(all.find(d=>d.name==='花榮')?.skill,96);
});
