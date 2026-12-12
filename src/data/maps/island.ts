import type {Tile} from '../../systems/world';

export const ISLAND_START = [
 ['headquarters',25,23],['housing',22,25],['housing',24,26],
 ['housing',28,25],['farmland',21,29],['fishery',16,31]
] as const;

export const ISLAND_HEROES = [
 [26,27],[18,31],[28,27],[23,30],[20,27],[27,24],[30,22],[24,24]
] as const;

// Reserve the alluvial plain before applying shoreline and woodland details.
export function islandTile(x:number,y:number):Tile {
 const cell=(kind:Tile['kind'],z=0)=>({x,y,kind,z});
 if(x>=25&&x<=40&&y>=29&&y<=44)return cell('plain');
 const radius=Math.hypot((x-32)/19.5,(y-32)/18.5);
 const wave=.045*Math.sin(x*.63+y*.25)+.035*Math.cos(y*.8-x*.31);
 const edge=radius+wave;
 const seed=(x*53+y*97+x*y*17)%101;
 if(edge>1.32){
  const height=Math.floor(2+2*Math.sin(x*.29)+2*Math.cos(y*.35)+Math.min(3,(edge-1.32)*8));
  if(x<4||height>=5)return cell('rock',Math.max(3,height));
  return cell(seed<72?'forest':'hill',Math.max(0,height));
 }
 if(x>=16&&x<=18&&y>=30&&y<=33)return cell('plain');
 if(edge>1||x<=15&&y>=30&&y<=33)return cell('river');
 const ridge=Math.hypot((x-23)/7,(y-19)/4);
 if(ridge<.85)return cell('rock',3+Math.floor((.85-ridge)*5));
 if(ridge<1.13&&y<23)return cell('forest',2);
 const high=x>=21&&x<=33&&y>=19&&y<=24;
 const mid=x>=19&&x<=36&&y>=18&&y<=28;
 const z=high?2:mid?1:0;
 if(x===26&&y>=25&&y<=28||y===27&&x>=19&&x<=26)return cell('road',z);
 if(edge>.86&&seed<61||x>38&&y<25&&seed<52)return cell('forest',z);
 if(x>=43&&y>=27&&y<=36&&edge<.86)return cell('plain',1);
 return cell('plain',z);
}
