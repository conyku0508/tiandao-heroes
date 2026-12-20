import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {figures} from '../src/view/FullFigure';
import {names} from '../src/data/people';
import pages from '../src/data/figurePages.json';

test('one occupied cell per registered character',async()=>{
 assert.equal(figures.length,350);
 assert.deepEqual(new Set(figures),new Set(names));
 for(const [i,page] of pages.entries()){
  assert.equal(page.length,i===18?14:16);
  const alpha=await sharp('public/people/'+i+'.webp').extractChannel('alpha').raw().toBuffer();
  assert.equal(alpha.length,960*960);
  for(const [j,name] of page.entries()){
   let pixels=0;
   for(let y=0;y<240;y++)for(let x=0;x<240;x++)
    if(alpha[(240*(j>>2)+y)*960+240*(j%4)+x]>128)pixels++;
   assert.ok(pixels>8000&&pixels<52000,name+' alpha '+pixels);
  }
 }
});
