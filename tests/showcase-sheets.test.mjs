import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import modelImports from '../shared/model-imports.json' with {type:'json'};
import {SHOWCASE_MODELS,FIGHTER_MODELS,PREPARED_SHIP_MODELS,preparedModelSuperseded} from '../shared/ship-assets.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import {showcaseSheet} from '../shared/showcase-sheets.mjs';
import {COMBAT_FLYER,FLYER_CANNON_ARCS} from '../shared/combat-flyers.mjs';
test('every model viewer entry resolves its own source or explicitly labelled reference',()=>{
 for(const model of SHOWCASE_MODELS){
  const sheet=showcaseSheet(model);
  if(model.sheetPending){assert.equal(model.faction,'Shadows',model.id);assert.equal(sheet,null);continue;}
  assert.ok(sheet?.button,model.id);
  if(sheet.url){assert.ok(existsSync(new URL('../public'+sheet.url,import.meta.url)),model.id);assert.ok(existsSync(new URL('../public'+sheet.url.replace(/-v\d+-schematic\.svg$/,'-live.svg'),import.meta.url)),model.id);}
  else assert.ok(['fighter-reference','craft-reference'].includes(sheet.kind),model.id);
 }
 assert.equal(showcaseSheet({id:'unknown'}),null);
});
test('legacy aliases, custom refits and every variant use their specific schematic',()=>{
 assert.equal(showcaseSheet({id:'attack-cruiser-rc2',label:'Vorchan'}).url,'/images/vorchan-v3-schematic.svg');
 assert.equal(showcaseSheet({id:'vorchar',label:'Vorchar'}).url,'/images/vorchar-v2-schematic.svg');
 for(const h of HULL_PROFILES){const m=SHOWCASE_MODELS.find(x=>x.id===h.id);if(m&&h.scsImage)assert.equal(showcaseSheet(m).url,h.scsImage,h.id);}
 for(const [id,m] of Object.entries(FIGHTER_MODELS)){const f=FIGHTER_CATALOG.find(x=>x.id===id),sheet=showcaseSheet(m);assert.equal(sheet.id,id);assert.equal(sheet.fighter,f);assert.equal(sheet.url,f.scsImage);if(f.scsImage)assert.equal(sheet.catalogueFirst,true);}
 const larisi=showcaseSheet({id:'larisi'}),scion=showcaseSheet({id:'scion'});assert.equal(larisi.kind,'craft-reference');assert.equal(larisi.craft.id,'centauri-larisi-assault-shuttle');assert.equal(larisi.craft.boxes,9);assert.equal(larisi.url,undefined);assert.equal(scion.kind,'craft-reference');assert.equal(scion.craft.id,'centauri-breaching-pod');assert.equal(scion.craft.boxes,16);assert.equal(scion.url,undefined);assert.ok(SHOWCASE_MODELS.some(m=>m.id==='scion'));
 const flyer=showcaseSheet({id:'minbari-flyer'});assert.equal(flyer.kind,'craft-reference');assert.equal(flyer.url,undefined);assert.equal(flyer.craft,COMBAT_FLYER);assert.equal(flyer.arcs,FLYER_CANNON_ARCS);assert.equal(flyer.craft.boxes,16);
});

test('prepared preview disappears only for its matching registered hull with live sheet available',()=>{
 const model=PREPARED_SHIP_MODELS.find(m=>m.id==='minbari-letann');
 const hull={id:'minbari-letann-v2-2e-sf2',faction:model.faction,modelUrl:model.url,modelFormat:model.format,selectable:false};
 assert.equal(preparedModelSuperseded(model,[hull]),true);
 assert.equal(preparedModelSuperseded(model,[{...hull,id:'minbari-letann-vfake'}]),false);
 assert.equal(preparedModelSuperseded(model,[{...hull,id:'minbari-tigara-v2-2e-sf'}]),false);
 assert.equal(preparedModelSuperseded(model,[{...hull,faction:'Centauri Republic'}]),false);
 assert.equal(preparedModelSuperseded(model,[{...hull,verification:{liveScsPending:true}}]),false);
});

test('registered Lias has its own live sheet and Lessara keeps its own SCS',()=>{
 const lias=SHOWCASE_MODELS.find(m=>m.id==='centauri-lias-v2-2e-sf'),lessara=SHOWCASE_MODELS.find(m=>m.id==='centauri-privateer-lessara-v1-2e-rp2');
 assert.ok(lias&&!lias.sheetPending);assert.equal(showcaseSheet(lias).url,'/images/lias-v2-schematic.svg');
 assert.equal(SHOWCASE_MODELS.some(m=>m.id==='centauri-lias'),false);
 assert.equal(lessara.url,lias.url);assert.equal(showcaseSheet(lessara).id,lessara.id);
 assert.notEqual(showcaseSheet(lessara).url,showcaseSheet(lias).url);
});

test('only Shadows have sheetless public entries; stored non-Shadow placeholder models stay off the list',()=>{
 const pending=SHOWCASE_MODELS.filter(m=>!showcaseSheet(m));
 assert.ok(pending.length>0);
 assert.ok(pending.every(m=>m.faction==='Shadows'&&m.sheetPending));
 assert.deepEqual(pending.map(m=>m.id).sort(),modelImports.models.filter(m=>m.faction==='Shadows'&&!Object.values(FIGHTER_MODELS).some(f=>f.id===m.id&&f.url===m.url)&&m.id!=='shadow-patrol-cruiser').map(m=>m.id).sort());
 const patrol=SHOWCASE_MODELS.find(m=>m.id==='shadow-patrol-cruiser-v1-2e-wa');
 assert.ok(patrol&&!patrol.sheetPending);assert.equal(showcaseSheet(patrol).url,'/images/shadow-patrol-cruiser-v1-2e-wa-v1-schematic.svg');assert.equal(SHOWCASE_MODELS.some(m=>m.id==='shadow-patrol-cruiser'),false);
 for(const m of PREPARED_SHIP_MODELS.filter(m=>m.faction!=='Shadows')){
  const displayed=SHOWCASE_MODELS.find(v=>v.id===m.id);
  if(displayed)assert.ok(!displayed.sheetPending&&showcaseSheet(displayed),m.id);
 }
 for(const id of ['earth-omega','minbari-blue-dwarf','minbari-sharlin-banded','minbari-nial','centauri-lias'])assert.ok(!SHOWCASE_MODELS.some(m=>m.id===id),id);
 for(const id of ['earth-starfury','earth-badger','minbari-blue-dwarf-v1-4-r1'])assert.ok(showcaseSheet(SHOWCASE_MODELS.find(m=>m.id===id)),id);
});
test('Minbari Ronati and both Narn T\'Rakh pod configurations have their own source-based cards',()=>{
 for(const [id,boxes,cost] of [['minbari-breaching-pod',21,60],['narn-breaching-pod',19,40],['narn-armed-breaching-pod',19,80]]){
  const model=SHOWCASE_MODELS.find(m=>m.id===id),sheet=showcaseSheet(model);
  assert.ok(model&&!model.sheetPending,id);assert.equal(sheet.kind,'craft-reference');assert.equal(sheet.craft.id,id);
  assert.equal(sheet.craft.boxes,boxes);assert.equal(sheet.craft.cost,cost);
 }
 const armed=SHOWCASE_MODELS.find(m=>m.id==='narn-armed-breaching-pod'),base=SHOWCASE_MODELS.find(m=>m.id==='narn-breaching-pod');
 assert.equal(armed.url,base.url);assert.equal(showcaseSheet(armed).craft.weapon.guns,2);assert.equal(showcaseSheet(base).craft.weapon,undefined);
});

test('Shadow fighter uses the existing mesh once and a staged reference, not a released SCS',()=>{
 const model=SHOWCASE_MODELS.filter(m=>m.id==='shadow-fighter');assert.equal(model.length,1);assert.ok(!model[0].sheetPending);const sheet=showcaseSheet(model[0]);assert.equal(sheet.kind,'fighter-reference');assert.equal(sheet.id,'shadow-medium-fighter-v2-2e-sf');assert.equal(sheet.fighter.selectable,false);assert.equal(sheet.url,undefined);
});
