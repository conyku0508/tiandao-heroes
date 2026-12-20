import {drawFigure,hasFigure,loadFigures,ready} from './FullFigure';
import type {FortressScene} from './FortressScene';

export function drawHeroPortraits(root:HTMLElement,scene:FortressScene){
 for(const canvas of Array.from(root.querySelectorAll<HTMLCanvasElement>('canvas[data-portrait]'))){
  const pos=Number(canvas.dataset.portrait),cell=scene.world.people[pos].portrait;
  const name=scene.world.people[pos].name;
  if(cell===undefined&&hasFigure(name)){
   const paint=()=>{
    if(!canvas.isConnected||!ready(scene,name))return;
    const ctx=canvas.getContext('2d')!;
    ctx.save();
    ctx.fillStyle='#eed8ab';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.scale(canvas.width/28,canvas.height/28);ctx.translate(14,51);
    drawFigure(scene,ctx,name,false,0,1);
    ctx.restore();
   };
   if(ready(scene,name))paint();else void loadFigures(scene,[name]).then(paint);
   continue;
  }
  const source=scene.textures.get(cell===undefined?'officers':cell>=16?'companions':'chiefs').getSourceImage() as HTMLImageElement;
  const width=source.width/4,height=source.height/(cell===undefined?2:4);
  const id=cell===undefined?(scene.marsh?[0,1,2,3,5,6,7][pos%7]:pos%8):cell%16;
  const ctx=canvas.getContext('2d')!;
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(source,id%4*width+2,Math.floor(id/4)*height+2,width-4,height-4,0,0,canvas.width,canvas.height);
 }
}
