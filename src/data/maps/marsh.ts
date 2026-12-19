import type {Tile} from '../../systems/world';
import type {BuildingKind} from '../rules';

// A road through the village, stepped banks, two landing places and a ford.
// Keep long, level, developable fields on BOTH banks.
export function marshTile(x:number,y:number,highlands=false):Tile{
 const cell=(kind:Tile['kind'],z=0)=>({x,y,kind,z});
 const wobble=Math.sin(x*.32)+.7*Math.cos(y*.49);
 const rim=Math.min(x,63-x,y,63-y)+wobble;
 const river=y-(x<22?Math.floor((22-x)/3):x>38?-Math.floor((x-38)/3):0);
 if(river>=32&&river<=(highlands?32:34)||!highlands&&(x===24||x===25)&&y>=21&&y<32
   ||!highlands&&Math.hypot((x-16)/9,(y-23)/6)<1
   ||!highlands&&Math.hypot((x-46)/10,(y-34)/7)<1)return cell('river');
 if(rim<4)return cell('rock',Math.max(2,Math.round(5-rim*.6+wobble)));
 if(rim<8)return cell('forest',2);
 if(x>=26&&x<=38&&y>=26&&y<=31||x>=18&&x<=23&&y>=27&&y<=31||x>=22&&x<=39&&y>=33&&y<=39){
  if(x===30||y===29||y===37&&x>=27&&x<=34)return cell('road');
  return cell('plain');
 }
 if(x===30&&y>=22&&y<=42||y===29&&x>=12&&x<49)return cell('road');
 if(river>=30&&river<=36)return cell('plain');
 const height=24-y+(highlands?1:0)+wobble;
 if(height>5&&x>22&&x<44)return cell(height>9?'rock':'forest',Math.min(6,Math.floor(height/3)));
 if(height>1&&x>25&&x<43)return cell(height>3?'hill':'plain',1);
 const grove=Math.sin(.45*x+.07*y)+Math.cos(.49*y-.19*x)+Math.sin(.34*y+.23*x);
 if(grove>(highlands?.55:1.2))return cell('forest');
 if(grove< -2&&y>40)return cell('hill',1);
 return cell('plain');
}
export function village(highlands:boolean,large:boolean){
 const sites:[BuildingKind,number,number][]=[
  ['headquarters',31,26],['farmland',27,27],['fishery',26,30],['housing',29,28],
  ['housing',32,30],['housing',34,28],['housing',36,30],['housing',22,28],
  ['housing',31,36],['housing',29,35],['bridge',30,32]
 ];
 if(!highlands)sites.push(['bridge',24,29],['bridge',25,29],['bridge',30,33],['bridge',30,34]);
 if(large)sites.push(['market',33,30],['tavern',28,30],['farmland',20,30],['barracks',32,35],
  ['housing',35,27],['housing',27,36],['housing',23,30],['housing',36,28]);
 return sites;
}
