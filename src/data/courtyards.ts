/** Row-major 4×4. Dimensions are world pixels after sampling. */
export const courtyards=[
 ['blossom-home',98,78],['willow-home',98,78],['barn',112,85],['lantern-home',94,74],
 ['market',135,104],['headquarters',154,128],['tavern',115,104],['store',112,90],
 ['pine',224,190],['blossom',58,58],['peak',235,215],['willow',62,60],
 ['vegetables',132,86],['grain',132,86],['bridge',132,94],['fishery',110,89]
] as const;

export function villageKey(kind:string,x:number,y:number){
 const variant=x*7+y*11;
 switch(kind){
  case 'housing':return ['lantern-home','willow-home','blossom-home'][variant%3];
  case 'farmland':return variant%2?'vegetables':'grain';
  case 'workshop':return variant%2?'store':'barn';
  case 'tree':return ['willow','pine','blossom','pine'][variant%4];
  case 'headquarters':case 'market':case 'tavern':case 'fishery':case 'bridge':return kind;
 }
}
