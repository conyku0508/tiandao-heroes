import type {FortressScene} from './FortressScene';

export function drawHeroPortraits(root:HTMLElement,scene:FortressScene){
 for(const canvas of Array.from(root.querySelectorAll<HTMLCanvasElement>('canvas[data-portrait]'))){
  const pos=Number(canvas.dataset.portrait),cell=scene.world.people[pos].portrait;
  const source=scene.textures.get(cell===undefined?'officers':cell>=16?'companions':'chiefs').getSourceImage() as HTMLImageElement;
  const width=source.width/4,height=source.height/(cell===undefined?2:4);
  const id=cell===undefined?(scene.marsh?[0,1,2,3,5,6,7][pos%7]:pos%8):cell%16;
  const ctx=canvas.getContext('2d')!;
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(source,id%4*width+2,Math.floor(id/4)*height+2,width-4,height-4,0,0,canvas.width,canvas.height);
 }
}
