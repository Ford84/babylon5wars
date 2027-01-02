import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import modelImports from '../shared/model-imports.json' with {type:'json'};
import {SHOWCASE_MODELS,FIGHTER_MODELS,PREPARED_SHIP_MODELS,preparedModelSuperseded} from '../shared/ship-assets.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import {showcaseSheet} from '../shared/showcase-sheets.mjs';
import {scsArtworkUrl} from '../shared/scs-sheet-presentations.mjs';
import {COMBAT_FLYER,FLYER_CANNON_ARCS} from '../shared/combat-flyers.mjs';
test('every model viewer entry resolves its own source or explicitly labelled reference',()=>{
 for(const model of SHOWCASE_MODELS){
  const sheet=showcaseSheet(model);
  if(model.sheetPending){assert.equal(model.faction,'Shadows',model.id);assert.equal(sheet,null);continue;}
  assert.ok(sheet?.button,model.id);
  if(sheet.url){
   assert.ok(existsSync(new URL('../public'+sheet.url,import.meta.url)),model.id);
   const artwork=scsArtworkUrl(sheet.url);
   assert.ok(artwork,model.id);
   assert.ok(existsSync(new URL('../public'+artwork,import.meta.url)),model.id);
  }
  else assert.ok(['fighter-reference','craft-reference'].includes(sheet.kind),model.id);
 }
 assert.equal(showcaseSheet({id:'unknown'}),null);
});
test('artwork resolution supports preserved sheets and legacy live sheets',()=>{
 assert.equal(scsArtworkUrl('/images/raider-battlewagon-v4-schematic.svg'),'/images/raider-battlewagon-v4-schematic.svg');
 assert.equal(scsArtworkUrl('/images/vorchan-v3-schematic.svg'),'/images/vorchan-live.svg');
 assert.equal(scsArtworkUrl('/images/civilian-freedom-station-2258-schematic.svg'),'/images/civilian-freedom-station-2258-live.svg');
 assert.equal(scsArtworkUrl('/images/unregistered.svg'),null);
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
 // All previously sheetless Shadow models can now be superseded by registered hulls.
 // The independent prepared-model inventory below remains the exact expected list.
 assert.ok(pending.every(m=>m.faction==='Shadows'&&m.sheetPending));
 assert.deepEqual(pending.map(m=>m.id).sort(),modelImports.models.filter(m=>m.faction==='Shadows'&&!preparedModelSuperseded(m)&&!Object.values(FIGHTER_MODELS).some(f=>f.id===m.id&&f.url===m.url)).map(m=>m.id).sort());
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

test('Shadow fighter uses the existing mesh once and the released source SCS',()=>{
 const model=SHOWCASE_MODELS.filter(m=>m.id==='shadow-fighter');assert.equal(model.length,1);assert.ok(!model[0].sheetPending);const sheet=showcaseSheet(model[0]);assert.equal(sheet.kind,'fighter');assert.equal(sheet.id,'shadow-medium-fighter-v2-2e-sf');assert.equal(sheet.fighter.selectable,true);assert.equal(sheet.url,'/images/shadow-medium-fighter-v2-2e-sf-v1-schematic.svg');
});

test('Shadow capital variants use the same registered mesh but retain separate source SCSs and viewer entries',()=>{
 const prepared=PREPARED_SHIP_MODELS.find(m=>m.id==='shadow-cruiser');assert.ok(prepared);assert.equal(preparedModelSuperseded(prepared),true);assert.ok(!SHOWCASE_MODELS.some(m=>m.id==='shadow-cruiser'));
 const ids=['cruiser','carrier','dreadnought'].map(n=>'shadow-'+n+'-v2-2e-sf');
 for(const id of ids){const entries=SHOWCASE_MODELS.filter(m=>m.id===id);assert.equal(entries.length,1,id);const [m]=entries;assert.equal(m.url,prepared.url,id);assert.equal(m.format,'glb-gzip',id);assert.ok(!m.sheetPending,id);const sheet=showcaseSheet(m);assert.equal(sheet.id,id);assert.equal(sheet.url,'/images/'+id+'-v1-schematic.svg');assert.ok(existsSync(new URL('../public'+sheet.url,import.meta.url)));}
 const double=PREPARED_SHIP_MODELS.find(m=>m.id==='shadow-double-cruiser');assert.ok(double);assert.equal(preparedModelSuperseded(double),true);assert.ok(!SHOWCASE_MODELS.some(m=>m.id===double.id));
 const dreadnought=SHOWCASE_MODELS.find(m=>m.id==='shadow-dreadnought-v2-2e-sf');assert.deepEqual(dreadnought.assembly,double.assembly);assert.equal(dreadnought.assembly.length,2);
});

test('native Battle Cruiser replaces prepared showcase model with its reviewed sheet',()=>{const model=SHOWCASE_MODELS.find(m=>m.id==='shadow-battle-cruiser-v1-2e-wa');assert.ok(model);assert.ok(!model.sheetPending);assert.equal(showcaseSheet(model).id,'shadow-battle-cruiser-v1-2e-wa');assert.ok(!SHOWCASE_MODELS.some(m=>m.id==='shadow-battle-cruiser'));});
