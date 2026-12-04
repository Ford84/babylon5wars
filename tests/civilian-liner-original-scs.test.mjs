import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CIVILIAN_LINER} from '../shared/civilian-liner.mjs';

function rectOf(tag){
 const a=Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
 if(tag.startsWith('<rect'))return [a.id,[+a.x,+a.y,+a.x+ +a.width,+a.y+ +a.height]];
 if(a.transform!=='matrix(1,0,0,-1,0,793)'||!a.d)return [a.id,null];
 const ns=a.d.match(/[+-]?(?:\d*\.\d+|\d+)/g)?.map(Number);
 let x,y,x2,y2;
 if(/^M[-.\d]+ [-.\d]+V[-.\d]+H[-.\d]+V[-.\d]+H[-.\d]+Z$/.test(a.d))[x,y,y2,x2]=ns;
 else if(/^M[-.\d]+ [-.\d]+H[-.\d]+V[-.\d]+H[-.\d]+V[-.\d]+Z$/.test(a.d))[x,y,x2,y2]=ns;
 else return [a.id,null];
 return [a.id,[Math.min(x,x2),793-Math.max(y,y2),Math.max(x,x2),793-Math.min(y,y2)]];
}
test('Civilian Passenger Liner original vector sheets align all 557 ship and lifeboat damage boxes',()=>{
 const systems=CIVILIAN_LINER.scs.systems.flatMap(s=>s.damageBoxes);
 const boats=CIVILIAN_LINER.scs.lifeboatTracks.flatMap(s=>s.damageBoxes);
 assert.equal(systems.length,445);assert.equal(boats.length,112);
 const expected=new Map([...systems,...boats].map(b=>[b.id,b.rect]));
 assert.equal(expected.size,557);
 for(const name of ['civilian-passenger-liner-live.svg','civilian-passenger-liner-v1-schematic.svg']){
  const svg=readFileSync(new URL('../public/images/'+name,import.meta.url),'utf8');
  assert.match(svg,/viewBox="0 0 612 792"/);
  const found=new Map();
  for(const m of svg.matchAll(/<(?:path|rect)\b[^>]*>/g)){
   const [id,rect]=rectOf(m[0]);if(!expected.has(id))continue;
   assert.ok(!found.has(id),'Duplicate '+id);found.set(id,rect);
  }
  assert.equal(found.size,expected.size);
  for(const [id,rect] of expected)assert.ok(found.get(id)?.every((v,i)=>Math.abs(v-rect[i])<0.002),name+': '+id);
  if(name.includes('-live')){assert.equal([...svg.matchAll(/<text\b/g)].length,132);assert.doesNotMatch(svg,/<script\b|\son\w+=|\sstyle=/);}
  else assert.doesNotMatch(svg,/<text\b/);
 }
});
