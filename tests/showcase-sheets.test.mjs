import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {SHOWCASE_MODELS,FIGHTER_MODELS} from '../shared/ship-assets.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import {showcaseSheet} from '../shared/showcase-sheets.mjs';
test('every model viewer entry resolves its own source or explicitly labelled reference',()=>{
 for(const model of SHOWCASE_MODELS){
  const sheet=showcaseSheet(model);
  if(model.sheetPending){assert.ok(['minbari-leshath','minbari-morshin','minbari-morshin-side-fins','minbari-morshin-tall-fins'].includes(model.id));assert.equal(sheet,null);continue;}
  assert.ok(sheet?.button,model.id);
  if(sheet.url){assert.ok(existsSync(new URL('../public'+sheet.url,import.meta.url)),model.id);assert.ok(existsSync(new URL('../public'+sheet.url.replace(/-v\d+-schematic\.svg$/,'-live.svg'),import.meta.url)),model.id);}
  else assert.equal(sheet.kind,'fighter-reference',model.id);
 }
 assert.equal(showcaseSheet({id:'unknown'}),null);
});
test('legacy aliases, custom refits and every variant use their specific schematic',()=>{
 assert.equal(showcaseSheet({id:'attack-cruiser-rc2',label:'Vorchan'}).url,'/images/vorchan-v3-schematic.svg');
 assert.equal(showcaseSheet({id:'vorchar',label:'Vorchar'}).url,'/images/vorchar-v2-schematic.svg');
 for(const h of HULL_PROFILES){const m=SHOWCASE_MODELS.find(x=>x.id===h.id);if(m&&h.scsImage)assert.equal(showcaseSheet(m).url,h.scsImage,h.id);}
 for(const [id,m] of Object.entries(FIGHTER_MODELS)){const f=FIGHTER_CATALOG.find(x=>x.id===id),sheet=showcaseSheet(m);assert.equal(sheet.id,id);assert.equal(sheet.fighter,f);assert.equal(sheet.url,f.scsImage);}
 assert.equal(showcaseSheet({id:'larisi'}).url,'/images/secundus-v2-schematic.svg');
 assert.equal(showcaseSheet({id:'minbari-flyer'}).url,'/images/white-star-v3-schematic.svg');
});
