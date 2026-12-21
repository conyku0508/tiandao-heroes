import {SIZE} from '../data/rules';
import type {Hero,World} from './world';

// Reverse Dijkstra, seeded at every usable entrance. Terrain cost is paid
// on entry in the forward direction, so charge the current tile here.
export function dispatchRoutes(w:World,workers:Hero[],entries:number[][]){
 const remaining=new Set(workers.map(h=>h.y*SIZE+h.x));
 const distance=new Int32Array(w.tiles.length).fill(-1);
 const next=new Int32Array(w.tiles.length).fill(-1);
 const buckets:number[][]=[[],[],[],[],[],[]];
 let pending=0;
 function push(i:number,d:number,to:number){
  distance[i]=d;next[i]=to;buckets[d%6].push(i);pending++;
 }
 for(const [x,y] of entries)if(w.walkable(x,y))push(y*SIZE+x,0,-1);
 for(let d=0;pending&&remaining.size;d++){
  const bucket=buckets[d%6];
  buckets[d%6]=[];
  for(const i of bucket){
   pending--;
   if(distance[i]!==d)continue;
   remaining.delete(i);
   const {x,y,z,kind}=w.tiles[i];
   const cost=d+(kind==='river'&&w.at(x,y)?.kind!=='bridge'?5:kind==='forest'?3:1);
   for(const j of [i+1,i-1,i+SIZE,i-SIZE]){
    const t=w.tiles[j];
    if(!t||Math.abs(t.x-x)>1||Math.abs(t.z-z)>1||distance[j]>=0&&distance[j]<=cost)continue;
    if(w.walkable(t.x,t.y))push(j,cost,i);
    else if(remaining.has(j)){distance[j]=cost;next[j]=i}
   }
  }
 }
 return (h:Hero)=>{
  let i=h.y*SIZE+h.x;
  if(distance[i]<0)return null;
  const path:number[]=[];
  while(next[i]!==-1){i=next[i];path.push(i)}
  return path;
 };
}
