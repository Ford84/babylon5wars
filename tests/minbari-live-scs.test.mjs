import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {hullModel,SHOWCASE_MODELS,FIGHTER_MODELS} from '../shared/ship-assets.mjs';
import {showcaseSheet} from '../shared/showcase-sheets.mjs';
import {scsDamageMarkers} from '../shared/scs-markers.mjs';
import {flyerTrackMarkers} from '../shared/white-star-scs-view.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {carrierFlyers} from '../shared/flyer-shuttle.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
for(const [name,count] of [['sharlin',4],['tinashi',2]]){
 const h=hullProfile('minbari-'+name+'-v3-2e-sf'),g=JSON.parse(read('ship-imports/'+name+'/source-geometry.json'));
 test(name+' original sheet and every runtime damage box align with vector source',()=>{
  for(const file of [name+'-v3-schematic.svg',name+'-live.svg'])assert.match(read('public/images/'+file),/viewBox="0 0 612 792"/);
  assert.match(read('public/images/'+name+'-live.svg'),/<text\b/);
  assert.equal(g.sourceSha256,h.source.sha256);assert.equal(validateShipRecord(h).valid,true);
  for(const s of h.scs.systems){const source=g.systems.find(x=>x.id===s.id);assert.deepEqual(s.damageBoxes.map(b=>b.rect.join(',')).sort(),source.damageBoxes.map(b=>b.rect.join(',')).sort());const marker=scsDamageMarkers({tracks:{[s.id]:{marked:1}}},h.id);assert.equal(marker.length,1);assert.deepEqual(marker[0].rect,s.damageBoxes[0].rect);}
  assert.equal(showcaseSheet(hullModel(h.id)).url,h.scsImage);assert.ok(SHOWCASE_MODELS.some(x=>x.id===h.id));
 });
 test(name+' individual flyer tracks retain all original cells and correct purchased/marked status',()=>{
  const carrier={id:'a',owner_id:'p1',label:h.name,q:0,r:0,facing:0,speed:0};
  const craft=carrierFlyers(carrier,h,count-1);craft[0].damage=3;
  const foreign={...craft[0],carrierId:'b',slot:count,damage:16,status:'destroyed'};
  const tracks=h.scs.combatFlyerTracks,marks=flyerTrackMarkers([...craft,foreign],tracks,'a');assert.equal(marks.length,count*16);assert.equal(marks.filter(x=>x.marked).length,3);assert.equal(marks.filter(x=>!x.purchased).length,16);
  assert.deepEqual(tracks.map(t=>t.damageBoxes.map(b=>b.rect)),g.combatFlyerTracks);
  craft[0].status='destroyed';assert.equal(flyerTrackMarkers(craft,tracks,'a').filter(x=>x.marked).length,16);
  const broken=structuredClone(h);broken.scs.combatFlyerTracks[0].damageBoxes[0].rect=broken.scs.systems[0].damageBoxes[0].rect;assert.equal(validateShipRecord(broken).valid,false);
 });
}
test('Nial defaults to catalogue data like Sentri and retains the original FCS',()=>{
 const m=FIGHTER_MODELS['minbari-nial-v3-2e-sf'];assert.ok(SHOWCASE_MODELS.some(x=>x.id===m.id));
 assert.equal(showcaseSheet(m).url,'/images/nial-v3-schematic.svg');assert.equal(showcaseSheet(m).catalogueFirst,true);assert.match(read('public/images/nial-live.svg'),/<text\b/);
});

test('Nial exact printed fighter tracks use the Centauri flight schema',()=>{
 const f=showcaseSheet(FIGHTER_MODELS['minbari-nial-v3-2e-sf']).fighter, cells=new Set();
 assert.equal(f.flightTracks.length,8);assert.equal(f.weapon.name,'Light Fusion Cannon');assert.equal(f.weapon.guns,3);assert.equal(f.weapon.damage,'1d6+4');assert.equal(f.weapon.linked,true);
 for(const [i,flight] of f.flightTracks.entries()){assert.equal(flight.flight,i+1);assert.equal(flight.fighters.length,6);for(const [j,slot] of flight.fighters.entries()){assert.equal(slot.slot,j+1);assert.equal(slot.damageBoxes.length,14);for(const r of [...slot.damageBoxes,slot.droppedOutRect,slot.destroyedRect]){assert.equal(r[2]-r[0],9);assert.equal(r[3]-r[1],9);assert.ok(!cells.has(String(r)));cells.add(String(r));}}}
 assert.equal(cells.size,768);assert.deepEqual(f.flightTracks[0].fighters[0].damageBoxes[0],[96.75,253,105.75,262]);assert.deepEqual(f.flightTracks[7].fighters[5].destroyedRect,[571.5,706.25,580.5,715.25]);
});
