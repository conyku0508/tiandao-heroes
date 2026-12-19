import type Phaser from 'phaser';

export function drawHeroPortraits(root:HTMLElement,scene:Phaser.Scene){
 const source=scene.textures.get('officers').getSourceImage() as HTMLImageElement;
 const width=source.width/4,height=source.height/2;
 for(const canvas of Array.from(root.querySelectorAll<HTMLCanvasElement>('canvas[data-portrait]'))){
  const id=Number(canvas.dataset.portrait);
  const ctx=canvas.getContext('2d')!;
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(source,id%4*width+2,Math.floor(id/4)*height+2,width-4,height-4,0,0,canvas.width,canvas.height);
 }
}
