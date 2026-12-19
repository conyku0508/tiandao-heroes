import Phaser from 'phaser';
type Point={x:number;y:number};

// Retain only vector strokes. A block spans 8x8 tiles and can be culled as one.
export class SurveyGrid {
 private blocks=new Map<number,{lines:Phaser.GameObjects.Graphics;bounds:Phaser.Geom.Rectangle}>();
 constructor(private scene:Phaser.Scene){}
 add(x:number,y:number,points:Point[]){
  const key=Math.floor(y/8)*8+Math.floor(x/8);
  let block=this.blocks.get(key);
  if(!block){
   const lines=this.scene.add.graphics().setDepth(-.85).lineStyle(1.15,0x102b24,.51).beginPath();
   const bounds=new Phaser.Geom.Rectangle(points[0].x,points[0].y,1,1);
   block={lines,bounds};
   this.blocks.set(key,block);
  }
  const {lines,bounds}=block;
  lines.moveTo(points[1].x,points[1].y).lineTo(points[2].x,points[2].y).lineTo(points[3].x,points[3].y);
  for(const p of points){
   bounds.left=Math.min(bounds.left,p.x);bounds.right=Math.max(bounds.right,p.x);
   bounds.top=Math.min(bounds.top,p.y);bounds.bottom=Math.max(bounds.bottom,p.y);
  }
 }
 finish(){for(const {lines} of this.blocks.values())lines.strokePath();}
 draw(enabled:boolean){
  const view=this.scene.cameras.main.worldView;
  for(const {lines,bounds} of this.blocks.values()){
   lines.visible=enabled&&bounds.right>=view.left-64&&bounds.left<=view.right+64&&
    bounds.bottom>=view.top-64&&bounds.top<=view.bottom+64;
  }
 }
 destroy(){for(const {lines} of this.blocks.values())lines.destroy();this.blocks.clear();}
}
