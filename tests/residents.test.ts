import {test} from 'node:test';
import assert from 'node:assert/strict';
import {World} from '../src/systems/world';
import {dailyFood,populationDay,settled,settleDay} from '../src/systems/residents';
import {validateSave} from '../src/services/save';

test('legacy distribution preserves totals, positions and the original slot data',()=>{
 const w=new World(),s=w.state;
 const old={...s,ruleset:'prototype-2',population:1801,buildings:s.buildings.map(({residents,...rest})=>rest)};
 const before=JSON.stringify(old),current=validateSave(old);
 assert.equal(settled(current),1801);
 assert.equal(JSON.stringify(old),before);
 assert.deepEqual(validateSave(current),current);
 assert.deepEqual(current.buildings.filter(b=>b.residents).map(b=>b.residents),[901,900]);
 assert.equal(new World(current).capacity(),2000);
 current.buildings[0].residents=1;assert.throws(()=>validateSave(current));
});
test('population is conserved on demolition, overflow leaves gradually',()=>{
 const w=new World(),s=w.state;
 w.demolish(w.at(21,29)!.id);
 assert.equal(settled(s),240);assert.equal(w.capacity(),1000);
 w.demolish(w.at(16,31)!.id);
 assert.equal(settled(s),0);assert.equal(s.population,240);
 assert.equal(populationDay(s).delta,-4);settleDay(s);assert.equal(s.population,236);
 assert.deepEqual(validateSave(s),s);
});
test('forecast and actual daily changes agree under taxation, growth and famine',()=>{
 const w=new World(),s=w.state;
 for(const tax of [15,35,20]){
  w.setTax(tax);if(tax===20)s.food=dailyFood(s);
  const d=populationDay(s),n=s.population;settleDay(s);
  assert.equal(s.population,n+d.delta);assert.equal(settled(s),s.population);assert.equal(s.satisfaction,d.satisfaction);
 }
});
test('road and market placement bonuses require completed neighbours',()=>{
 const w=new World();const farm=w.at(21,29)!;
 const before=w.yield(farm);
 assert.equal(w.build('market',24,29),null);
 const market=w.at(24,29)!;
 assert.equal(w.yield(farm),before);assert.equal(w.yield(market),0);
 market.progress=1;assert.ok(w.yield(farm)>before);w.build("road",24,28);const road=w.at(24,28)!;assert.equal(w.siteBonus("market",24,29).road,false);road.progress=1;assert.ok(w.siteBonus('market',24,29).road);
});
test('only the unplaced household leaves when capacity falls one short',()=>{
 const s=validateSave({...new World().state,ruleset:'prototype-2',population:2001});
 assert.equal(settled(s),2000);
 settleDay(s);
 assert.equal(s.population,2000);
 assert.equal(settled(s),2000);
 assert.equal(populationDay(s).delta,0);
});
