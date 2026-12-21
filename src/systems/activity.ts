import {RULES,type BuildingKind} from '../data/rules';
import type {World,Hero} from './world';

// Prototype timings, in simulation ticks. No real-time clocks in save data.
export const fieldDuration={hunt:120,clear:100};
export const sounds={
 music:'背景音樂',ui:'操作',walk:'腳步',boat:'划船',build:'營建',clear:'整地',farm:'開墾',
 fish:'捕魚',trade:'市場',drink:'酒館',forge:'打鐵',train:'演武',hunt:'狩獵',fight:'搏獸',
 write:'議事',rain:'下雨',wind:'大風'
};
export type Sound=keyof typeof sounds;
export type Activity=Exclude<Sound,'music'|'ui'|'rain'|'wind'>|'idle';
const work:Record<BuildingKind,Activity>={
 clinic:'write',headquarters:'write',housing:'build',farmland:'farm',fishery:'fish',market:'trade',tavern:'drink',
 barracks:'forge','training-ground':'train',road:'clear',bridge:'build',fence:'build'
};
export function activity(world:World,h:Hero):Activity{
 if((h.path.length||h.target===null)&&world.tile(h.x,h.y).kind==='river'&&!world.at(h.x,h.y))return 'boat';
 if(h.path.length)return 'walk';
 if(h.status==='操練')return 'train';
 if(h.status==='勸說中')return 'write';
 if(h.status==='休息')return 'idle';
 if(h.field)return h.field.kind==='clear'?'clear':h.field.progress<72?'hunt':'fight';
 const b=h.target===null?null:world.state.buildings.find(b=>b.id===h.target);
 if(!b)return 'idle';
 if(b.progress<1)return b.kind==='farmland'?'farm':b.progress<.12?'clear':'build';
 return work[b.kind];
}
export function weather(w:World){
 const day=Math.floor(w.state.tick/RULES.dayTicks);
 const sky=(['晴','雨','大風','晴','晴','大風','雨','晴','雨','晴'] as const)[day%10];
 return sky==='雨'&&w.date?.winter?'雪':sky;
}
