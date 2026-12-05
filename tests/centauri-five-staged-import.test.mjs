import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {hullModel,SHOWCASE_MODELS} from '../shared/ship-assets.mjs';
import {readFileSync,existsSync} from 'node:fs';
const slugs=['altaron','accelerator-primus','emperors-transport','kendari-upgraded','primus-maximus'];
test('five official variants retain canonical JSON, exact damage count, own SCS and parent models with separate source archive and runtime activation',()=>{
 let total=0;
 for(const slug of slugs){
  const source=JSON.parse(readFileSync(new URL('../ship-imports/'+slug+'/ship.json',import.meta.url),'utf8'));
  const h=getBuiltinShip(source.id);
  assert.ok(h,source.id);
  const active=slug!=='emperors-transport';assert.equal(h.selectable,active);assert.equal(h.automaticCombatReady,active);assert.equal(source.selectable,false);assert.equal(source.automaticCombatReady,false);if(active)assert.equal(h.activationEvidence.hullId,h.id);
  assert.equal(h.source.classification,'official-aog');
  assert.equal(h.source.publicationStatus,'official-published');
  assert.equal(h.damageDiagram.totalBoxes,source.damageDiagram.totalBoxes);
  assert.equal(h.scs.systems.reduce((n,s)=>n+s.damageBoxes.length,0),h.damageDiagram.totalBoxes);
  total+=h.damageDiagram.totalBoxes;
  assert.equal(hullModel(h.id).url,hullModel(h.variantOf).url);
  assert.ok(SHOWCASE_MODELS.some(m=>m.id===h.id));
  for(const image of [h.scsImage,h.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg')])assert.ok(existsSync(new URL('../public'+image,import.meta.url)),image);
 }
 assert.equal(total,2311);
});
