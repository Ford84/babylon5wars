import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {typographyReview} from '../scripts/historical-scs-typography.mjs';
const expected={"centauri-balsavor-v1-2e-v6":{"points":430,"weapons":6,"boxes":304,"sensor":7,"period":{"start":1985,"end":2004}},"centauri-balsavor-v1-2e-v6-2005":{"points":435,"weapons":6,"boxes":304,"sensor":7,"period":{"start":2005,"end":null}},"centauri-varilon-v1-2e-v6":{"points":345,"weapons":10,"boxes":303,"sensor":7,"period":{"start":1985,"end":2004}},"centauri-varilon-v1-2e-v6-2005":{"points":350,"weapons":10,"boxes":303,"sensor":7,"period":{"start":2005,"end":null}},"centauri-navask-v2-2e-wcr":{"points":380,"weapons":8,"boxes":299,"sensor":6,"period":{"start":1966,"end":2001}},"centauri-navask-v2-2e-wcr-2002":{"points":400,"weapons":10,"boxes":295,"sensor":7,"period":{"start":2002,"end":null}}};
const moved={"w_07":[[245.57242,298.66256,252.32242,305.41256],[245.57242,305.41256,252.32242,312.16256]],"w_08":[[269.57242,298.66256,276.32242,305.41256],[269.57242,305.41256,276.32242,312.16256]],"w_09":[[344.10742,298.66256,350.85742,305.41256],[344.10742,305.41256,350.85742,312.16256]],"w_10":[[368.10742,298.66256,374.85742,305.41256],[368.10742,305.41256,374.85742,312.16256]]};
for(const [id,want] of Object.entries(expected))test(id+' standalone historical SCS',()=>{
 const h=hullProfile(id);assert.ok(h.selectable&&h.automaticCombatReady);
 assert.equal(h.combatPoints,want.points);assert.equal(h.sensorStrength,want.sensor);assert.deepEqual(h.servicePeriod,want.period);
 assert.equal(h.weaponMounts.length,want.weapons);assert.equal(h.scs.systems.reduce((n,s)=>n+s.damageBoxes.length,0),want.boxes);
 assert.equal(h.smallCraftDamageTracks.ordinaryShuttles.flat().length,18);
 const get=k=>h.scs.systems.find(s=>s.id===k);
 const late=want.period.end===null,navask=id.includes('navask');
 assert.equal(get('retro_port').armour,late?4:3);assert.equal(get('retro_starboard').armour,late?4:3);assert.equal(get('main_centre').armour,navask?(late?3:2):(late?4:3));assert.equal(get('sensors').iconValue,want.sensor);
 const rectangles=[...h.scs.systems.flatMap(s=>s.damageBoxes),...h.smallCraftDamageTracks.ordinaryShuttles.flat()];
 // PDF fill/stroke pairs can differ by a tiny coordinate rounding error.
 for(let i=0;i<rectangles.length;i++)for(let j=0;j<i;j++){
  const a=rectangles[i],b=rectangles[j];
  assert.ok(Math.max(...a.rect.map((v,k)=>Math.abs(v-b.rect[k])))>=0.01,'Duplicate physical cell '+a.id+' / '+b.id);
 }
 if(id.includes('varilon')){
  assert.equal(get('primary_structure').boxes,50);
  assert.deepEqual(get('primary_structure').rows,[6,6,14,14,6,4]);
  assert.ok(!get('primary_structure').damageBoxes.some(b=>b.id==='primary_structure:32'));
 }
 for(const b of rectangles)assert.ok(b.rect[0]>=0&&b.rect[1]>=0&&b.rect[2]<=612&&b.rect[3]<=792&&b.rect[0]<b.rect[2]&&b.rect[1]<b.rect[3]);
 if(id==='centauri-navask-v2-2e-wcr-2002')for(const [key,rects] of Object.entries(moved)){assert.deepEqual(get(key).damageBoxes.map(b=>b.rect),rects);const w=h.weaponMounts.find(w=>w.mountNumber===get(key).mountNumber);assert.equal(w.weaponId,'light-particle-beam');assert.deepEqual([w.arc.start,w.arc.end],get(key).mountNumber<=8?[240,60]:[300,120]);}
 const read=suffix=>readFileSync('public/images/'+id+suffix+'.svg','utf8'),staticSvg=read('-v1-schematic'),live=read('-live');
 const pathTags=s=>[...s.matchAll(/<path\b[^>]*>/g)].map(m=>m[0]);
 assert.deepEqual(pathTags(live),pathTags(staticSvg),'Non-text path geometry must be identical');
 assert.ok(staticSvg.includes('service '+want.period.start+(late?'+':'-'+want.period.end)));
 assert.ok(!live.includes('<title>'));
 assert.equal([...live.matchAll(/<use\b[^>]*data-text=/g)].length,0,'No substituted text glyphs should remain live');
 assert.equal([...live.matchAll(/<text data-scs-restored-font=/g)].length,[...staticSvg.matchAll(/<use\b[^>]*data-text=/g)].length);
 for(const font of typographyReview(id).requiredFonts)assert.ok(live.includes('font-family="'+font.family+'"'));
});
