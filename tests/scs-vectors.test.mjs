import {createHash} from 'node:crypto';
import ship from '../shared/ships/confederation/confederation-constellation-v1-2e-st.mjs';
import {convert} from '../scripts/scs-vectors/convert-constellation.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {listVectors,placeVector} from '../scripts/scs-vectors/index.mjs';
import recipes from '../scripts/scs-vectors/recipes.json' with {type:'json'};
import {constellationIcons} from '../scripts/scs-vectors/constellation.mjs';
import {shieldIconValues} from '../shared/scs-shield-icons.mjs';
import {constellationTestHull} from '../shared/confederation-constellation-test.mjs';

test('reviewed inventory, source identities, native strokes and disjoint cells',()=>{
 const entries=listVectors();
 assert.deepEqual(entries.map(x=>x.id).sort(),Object.keys(recipes.components).sort());
 const cells=new Set();
 for(const item of entries){
  const spec=recipes.components[item.id],v=placeVector(item.id);
  assert.equal(item.kind,spec.kind);
  assert.deepEqual(v.source,recipes.sources[spec.sheet]);
  assert.match(v.svg,/<path /);
  assert.doesNotMatch(v.svg,/<(?:image|script|use|text)|\bhref=|\bstyle=|\bon\w+=/);
  if(!item.boxes)continue;
  const track=placeVector(item.id,{layers:['cells']});
  assert.equal((track.svg.match(/stroke-width="1\.5"/g)??[]).length,item.boxes);
  if(item.sheet!=='constellation'||item.id==='damage-box')continue;
  for(const rect of v.boxes){
   assert.ok(!cells.has(rect.join(',')));
   cells.add(rect.join(','));
   assert.ok(Math.abs(rect[2]-rect[0]-6.75)<.02&&Math.abs(rect[3]-rect[1]-6.75)<.02);
  }
 }
 assert.equal(cells.size,402);
 assert.equal(listVectors('warp-engine').length,4);
 assert.equal(placeVector('tractor').boxes.length,4);
 assert.equal(placeVector('jump-engine.vorchan').boxes.length,16);
 assert.notEqual(placeVector('em-shield.vorlon').svg,placeVector('gravitic-shield.starfire').svg);
});

test('native assemblies translate as a unit without stretching or inventing boxes',()=>{
 const original=placeVector('warp-engine.1'),copy=placeVector('warp-engine.1',{dx:5,dy:-3,boxCount:26});
 assert.equal(copy.boxes.length,26);
 assert.deepEqual(copy.boxes[0],original.boxes[0].map((v,i)=>+(v+(i%2?-3:5)).toFixed(4)));
 assert.equal(copy.svg.replace('translate(5 -3)','translate(0 0)'),original.svg);
 assert.equal(placeVector('sensor',{layers:['body']}).boxes.length,0);
 assert.throws(()=>placeVector('warp-engine.1',{boxCount:45}),/mismatch/);
 assert.throws(()=>placeVector('missing'),/Unknown/);
 assert.throws(()=>placeVector('sensor',{layers:['missing']}),/layer/);
 assert.throws(()=>placeVector('sensor',{dx:Infinity}),/offset/);
});

test('both sheets contain all four native facing icons and no shield damage grid',()=>{
 const h=constellationTestHull();
 for(const outlined of [false,true]){
  const path=outlined?h.scsImage:h.scsImage.replace('-v1-schematic','-live');
  const svg=readFileSync(new URL('../public'+path,import.meta.url),'utf8');
  assert.ok(svg.includes(constellationIcons(h,{outlined})));
  assert.equal(svg.match(/data-shield-icon=/g).length,4);
  assert.doesNotMatch(svg,/data-shield-box-id|projection_/);
 }
 assert.deepEqual(shieldIconValues({},{}),[]);
 const full=shieldIconValues(h);
 assert.equal(full.length,4);
 assert.ok(full.every(x=>x.strength===36&&x.maximum===36));
 const field={strength:{forward:26,port:0,aft:36,starboard:39},maximum:{starboard:40}};
 const values=shieldIconValues(h,{regenerativeShields:field});
 assert.deepEqual(Object.fromEntries(values.map(v=>[v.face,[v.strength,v.maximum]])),
  {forward:[26,36],port:[0,36],aft:[36,36],starboard:[39,40]});
});


test('Confederation refit uses the native hull, compound bodies and source cell strokes',()=>{
 const h=constellationTestHull();
 for(const path of [h.scsImage,h.scsImage.replace('-v1-schematic','-live')]){
  const svg=readFileSync(new URL('../public'+path,import.meta.url),'utf8');
  assert.equal(convert(svg),svg);
  assert.ok(svg.includes(placeVector('hull.constellation').svg));
  assert.equal(svg.match(/data-key-slot=/g).length,5);
  const tracks=svg.split('<g data-component="').slice(1);
  for(const track of tracks){
   const id=track.split('"')[0];
   const before=track.split('<rect data-damage-box-id=')[0];
   assert.match(before,/stroke-width="1\.5" fill="white">\s*$/,id);
   if(id.endsWith('_structure'))continue;
   if(id.includes('interceptor'))assert.match(before,/data-source-vector="524"/);
   else assert.match(before,/data-source-vector="[a-z]/,id);
   if(id==='jump_aft_centre')assert.match(before,/data-source-vector="jump-engine.vorchan"/);
   if(id.startsWith('warp_'))assert.match(before,/data-source-vector="warp-engine.1"/);
  }
 }
});

test('both playable editions bind every printed box to the imported system and damage ordinal',()=>{
 const imported=JSON.parse(readFileSync(new URL('../ship-imports/'+ship.id+'/ship.json',import.meta.url)));
 assert.deepEqual(ship.scs,imported.scs);
 const tracks=new Map(ship.scs.systems.map(s=>[s.id,s]));
 assert.equal(tracks.size,49);
 for(const path of [ship.scsImage,ship.scsImage.replace('-v1-schematic','-live')]){
  const svg=readFileSync(new URL('../public'+path,import.meta.url),'utf8');
  const seen=new Set();
  for(const group of svg.split('<g data-component="').slice(1)){
   const system=tracks.get(group.split('"')[0]);
   const cells=[...group.matchAll(/<rect data-damage-box-id="([^"]+)" x="([\d.]+)" y="([\d.]+)" width="6.75" height="6.75" data-system-id="([^"]+)" data-box-number="(\d+)"\/>/g)];
   assert.equal(cells.length,system.boxes,system.id);
   for(const [index,[,id,x,y,owner,ordinal]] of cells.entries()){
    assert.ok(!seen.has(id),id);
    seen.add(id);
    assert.equal(owner,system.id);
    assert.equal(+ordinal,index+1);
    assert.deepEqual(system.damageBoxes[index],{id,rect:[+x,+y,+x+6.75,+y+6.75]});
   }
  }
  assert.equal(seen.size,725);
  // A stale coordinate must be rebuilt from the playable record.
  const stale=svg.replace('x="262.375" y="290.5"','x="0" y="0"');
  assert.notEqual(stale,svg);
  assert.equal(convert(stale),svg);
 }
});

test('both playable sheets fill the portrait panel with the supplied ship image',()=>{
 for(const path of [ship.scsImage,ship.scsImage.replace('-v1-schematic','-live')]){
  const svg=readFileSync(new URL('../public'+path,import.meta.url),'utf8');
  const images=svg.match(/<image [^>]+\/>/g);
  assert.equal(images.length,2);
  const photo=images.find(i=>i.includes('data-constellation-portrait'));
  assert.ok(photo);
  const [x,y,width,height]=['x','y','width','height'].map(k=>Number(photo.match(new RegExp(' '+k+'="([\\d.]+)"'))[1]));
  assert.deepEqual([x,y,width,height],[18,18,194.47,109.3]);
  assert.ok(Math.abs(width*607/1080-height)<.01);
  assert.ok(x+width<216&&y+height<134);
  assert.match(photo,/preserveAspectRatio="xMidYMid slice"/);
  const jpg=Buffer.from(photo.match(/data:image\/jpeg;base64,([^"]+)/)[1],'base64');
  assert.equal(createHash('sha256').update(jpg).digest('hex'),'79fe26a1d855e5106a55855d152a3290c270d78f3939ab36a4f7783a45cc146b');
 }
});
