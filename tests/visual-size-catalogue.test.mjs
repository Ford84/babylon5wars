import test from 'node:test';
import assert from 'node:assert/strict';
import {STANDARD_VISUAL_SIZES,FIRST_ONE_VISUAL_SIZES,firstOneVisualRace,VISUAL_HULL_FAMILIES,visualSizeFor,visualSizeCatalogue} from '../shared/visual-size-catalogue.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {isLightCombatVessel} from '../shared/reactor-survival.mjs';
import {shipDisplayName} from '../shared/ship-races.mjs';
import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import {hullModel,fighterModel,SMALL_CRAFT_ASSETS,SHOWCASE_MODELS,PREPARED_SHIP_MODELS,activeFighterSlots,glbPreviewExtent,showcaseFormation,tacticalHullModel,tacticalFighterModel,showcaseOpenPetalModel} from '../shared/ship-assets.mjs';
test('visual size targets retain the agreed linear proportions',()=>{
 for(const [id,percent,map,preview] of [['fighter',10,1.75,3.5],['superheavyFighter',13,2.275,4.55],['shuttle',15,2.625,5.25],['patrol',20,3.5,7],['destroyer',30,5.25,10.5],['frigate',40,7,14],['lightCruiser',60,10.5,21],['cruiser',80,14,28],['heavyCruiser',100,17.5,35],['battlecruiser',125,21.875,43.75],['battleship',150,26.25,52.5],['superheavy',175,30.625,61.25],['planetKiller',250,43.75,87.5]])assert.deepEqual([STANDARD_VISUAL_SIZES[id].percent,STANDARD_VISUAL_SIZES[id].mapSize,STANDARD_VISUAL_SIZES[id].previewSize],[percent,map,preview]);
 for(const key of Object.values(VISUAL_HULL_FAMILIES))assert.ok(STANDARD_VISUAL_SIZES[key],key);
});
test('registered hull catalogue assigns every current hull and preserves variants',()=>{
 const rows=visualSizeCatalogue(HULL_PROFILES),missing=rows.filter(r=>!r.size);
 assert.deepEqual(missing.map(r=>r.id),[]);
 assert.equal(rows.find(r=>r.id==='vorlon-battle-destroyer-v2-2e-sf')?.size?.id,'frigate');
 assert.equal(rows.find(r=>r.id==='earth-tethys-v2-2e-sf')?.size?.id,'patrol');
 assert.equal(rows.find(r=>r.id==='earth-omega-v3-2e-sf')?.size?.id,'battlecruiser');
 const byId=new Map(rows.map(r=>[r.id,r]));
 for(const [id,parent] of [['centauri-privateer-alzara-v1-2e-rp2','centauri-altarian-v2-2e-sf'],['centauri-plasma-kutai-v1-2e-s5','centauri-kutai-v2-2e-sf'],['minbari-letann-v2-2e-sf2','minbari-tinashi-v3-2e-sf'],['narn-gquonth-v2-2e-sf','narn-gquan-v3-2e-sf']])assert.equal(byId.get(id)?.size,byId.get(parent)?.size,id);
 for(const fighter of FIGHTER_CATALOG)assert.equal(visualSizeFor(fighter,{kind:'fighter'}).percent,/^super[- ]?heavy fighter$/i.test(fighter.class)?13:10);
 assert.equal(visualSizeFor({}, {kind:'shuttle'}).percent,15);
 assert.equal(visualSizeFor({id:'unknown',name:'Cruiser'}),null);
});
test('Shadow ships receive 25% larger linear sizes, but fighters retain standard size',()=>{
 for(const [slug,percent,folder] of [['shadow-fighter',10,'fighters'],['shadow-scout-destroyer',37.5,'ships'],['shadow-patrol-cruiser',75,'ships'],['shadow-cruiser',100,'ships'],['shadow-double-cruiser',100,'ships'],['shadow-battle-cruiser',156.25,'ships']])assert.equal(visualSizeFor({id:slug,url:'/models/'+folder+'/'+slug+'.glb.gz',sheetPending:true}).percent,percent);
});

test('runtime hull and preview entries use one catalogue, except provisional station sizes',()=>{
 const rows=visualSizeCatalogue(HULL_PROFILES);
 for(const row of rows){
  const actual=hullModel(row.id);assert.ok(actual,row.id);
  if(row.size.provisional){assert.equal(actual.visualSizeCategory,undefined,row.id);continue;}
  assert.equal(actual.mapSize,row.size.mapSize,row.id);assert.equal(actual.previewSize,row.size.previewSize,row.id);
  const viewer=SHOWCASE_MODELS.find(m=>m.id===row.id);if(viewer)assert.equal(viewer.previewSize,row.size.previewSize,row.id);
 }
 for(const f of FIGHTER_CATALOG){const model=fighterModel(f.id);const expected=visualSizeFor(f,{kind:'fighter'});assert.equal(model.mapSize,expected.mapSize,f.id);assert.equal(model.previewSize,expected.previewSize,f.id);assert.equal(model.formation.length,f.fighterCount===1?1:6);}
 for(const id of ['scion','larisi','earthPod','narnPod','minbariPod','minbariFlyer']){const m=SMALL_CRAFT_ASSETS[id];assert.equal(m.mapSize,2.625,id);assert.equal(m.previewSize,5.25,id);}
 for(const m of SHOWCASE_MODELS.filter(m=>m.visualSizeCategory)){assert.equal(glbPreviewExtent(m,{x:.25,y:.1,z:.2}),.25,m.id);}
 assert.deepEqual(activeFighterSlots({fighters:Array.from({length:6},(_,i)=>({slot:i+1,destroyed:i===2}))}),[1,2,4,5,6]);
 for(const models of [PREPARED_SHIP_MODELS,SHOWCASE_MODELS]){
  const cruiser=models.find(m=>m.id==='shadow-cruiser'),double=models.find(m=>m.id==='shadow-double-cruiser');
  assert.ok(cruiser&&double);
  assert.equal(double.visualSizeCategory,'cruiser');
  assert.equal(double.mapSize,17.5);assert.equal(double.previewSize,35);
  assert.equal(double.mapSize,cruiser.mapSize);assert.equal(double.previewSize,cruiser.previewSize);
  assert.equal(showcaseFormation(double).length,1);
  for(const m of models.filter(m=>m.faction==='Shadows'))assert.ok(m.visualSizeCategory,m.id);
 }
});

test('viewer groups all actual LCVs, not medium patrol ships',()=>{
 const lcvs=HULL_PROFILES.filter(isLightCombatVessel);assert.ok(lcvs.length);
 for(const h of lcvs){
  const model=hullModel(h.id),formation=showcaseFormation(model);
  assert.equal(formation.length,4,h.id);
  assert.equal(new Set(formation.map(p=>p.slice(0,3).join(','))).size,4,h.id);
  assert.equal(model.mapSize,visualSizeFor(h,{lookup:id=>HULL_PROFILES.find(x=>x.id===id)}).mapSize,h.id);
 }
 const tethys=hullModel('earth-tethys-v2-2e-sf');
 assert.equal(tethys.visualSizeCategory,'patrol');assert.equal(showcaseFormation(tethys).length,1);
 assert.equal(showcaseFormation(SMALL_CRAFT_ASSETS.sentri).length,6);
 assert.equal(showcaseFormation(SMALL_CRAFT_ASSETS.scion).length,6);
 assert.equal(showcaseFormation(SMALL_CRAFT_ASSETS.larisi).length,3);
});
test('faction prefixes are removed from display labels without changing names in source records',()=>{
 for(const [name,expected] of [['Centauri Vorchan Attack Cruiser','Vorchan Attack Cruiser'],['EA Starfury','Starfury'],['Earth Alliance Omega Destroyer','Omega Destroyer'],['Earth Lamprey Breaching Pod','Lamprey Breaching Pod'],['Minbari Flyer','Flyer'],["Narn T'Rakh Breaching Pod","T'Rakh Breaching Pod"],['Vorlon Empire Light Cruiser','Light Cruiser'],['Shadow Cruiser','Cruiser'],['Interstellar Alliance White Star','White Star'],['Civilian Passenger Liner','Civilian Passenger Liner'],['White Star (Standard Model)','White Star (Standard Model)']]){
  assert.equal(shipDisplayName(name),expected);assert.equal(shipDisplayName(expected),expected);
 }
 for(const m of SHOWCASE_MODELS)assert.equal(m.label,shipDisplayName(m.label),m.id);
 assert.ok(!SHOWCASE_MODELS.some(m=>m.id==='vorlon-transport-open'));
});

test('new Centauri bases retain the existing provisional station categories',()=>{
 const rows=visualSizeCatalogue(HULL_PROFILES);
 for(const [id,category] of [['centauri-kraken-v2-2e-sf','starbase'],['centauri-marcanos-v2-2e-sf','civilianStation']]){
  const row=rows.find(r=>r.id===id);assert.equal(row?.category,category,id);assert.equal(row?.size?.provisional,true,id);assert.equal(hullModel(id).visualSizeCategory,undefined,id);
 }
});

test('Sharlin keeps its absolute extent, Shargoti is exactly 125%, and larger ships remain distinct',()=>{
 const sharlin=hullModel('minbari-sharlin-v3-2e-sf'),shargoti=HULL_PROFILES.find(h=>h.id.startsWith('minbari-shargoti-v'));
 assert.ok(sharlin&&shargoti);
 const battlecruiser=hullModel(shargoti.id);
 assert.equal(sharlin.mapSize,17.5);assert.equal(sharlin.previewSize,35);
 assert.equal(battlecruiser.mapSize/sharlin.mapSize,1.25);assert.equal(battlecruiser.previewSize/sharlin.previewSize,1.25);
 assert.ok(STANDARD_VISUAL_SIZES.superheavy.mapSize>STANDARD_VISUAL_SIZES.battleship.mapSize);
});
test('non-fighter mobile categories receive exactly 1.25x for Shadow and Vorlon, not hybrid younger races',()=>{
 for(const [id,size] of Object.entries(STANDARD_VISUAL_SIZES)){
  const first=FIRST_ONE_VISUAL_SIZES[id];
  if(size.provisional||['fighter','superheavyFighter'].includes(id)){assert.equal(first,size);continue;}
  assert.equal(first.percent,size.percent*1.25);
  assert.equal(first.mapSize,size.mapSize*1.25);assert.equal(first.previewSize,size.previewSize*1.25);
 }
 assert.equal(firstOneVisualRace({id:'vorlon-borrowed-mesh',faction:'Minbari'}),false);
 assert.equal(firstOneVisualRace({faction:'Interstellar Alliance',firstOneTechnology:true}),false);
 assert.deepEqual(['satellite','civilianStation','starbase'].map(k=>[STANDARD_VISUAL_SIZES[k].mapSize,STANDARD_VISUAL_SIZES[k].previewSize]),[[3.5,7],[35,70],[42,84]]);
 const light=hullModel('vorlon-light-cruiser-v2-2e-sf');assert.equal(light.mapSize,13.125);
 assert.equal(tacticalHullModel({public_state:{libraryId:'vorlon-light-cruiser-v2-2e-sf'}}).mapSize,light.mapSize);
 for(const petals of [false,true])assert.equal(tacticalFighterModel({flightType:'vorlon-heavy-fighter-v2-2e-sf',vorlonPetalsOpen:petals}).mapSize,1.75);
 const closed=hullModel('vorlon-transport-v2-2e-sf'),open=showcaseOpenPetalModel(closed);
 assert.equal(closed.mapSize,4.375);assert.equal(open.mapSize,closed.mapSize);assert.equal(open.previewSize,closed.previewSize);
});

test('Vorlon Strike Cruiser retains cruiser size despite using the single Heavy Fighter mesh',()=>{
 const h=HULL_PROFILES.find(x=>x.id==='vorlon-strike-cruiser-v1-2e-wa');assert.equal(h?.modelDeferred,false);const m=hullModel(h.id);assert.equal(m.format,'glb-gzip');assert.equal(m.url,'/models/ships/vorlon-heavy-fighter.glb.gz');assert.equal(m.formation,undefined);assert.equal(m.visualSizeCategory,'cruiser');assert.equal(m.mapSize,17.5);assert.equal(m.previewSize,35);
});

test('Planet-Killer uses the dedicated owner-approved 250% category with Vorlon scaling',()=>{
 const id='vorlon-planet-killer-v2-2e-sf',m=hullModel(id);
 assert.equal(m.visualSizeCategory,'planetKiller');assert.equal(m.mapSize,54.6875);assert.equal(m.previewSize,109.375);assert.ok(m.mapSize>FIRST_ONE_VISUAL_SIZES.superheavy.mapSize);
 assert.equal(SHOWCASE_MODELS.find(x=>x.id===id).mapSize,m.mapSize);assert.equal(PREPARED_SHIP_MODELS.find(x=>x.id==='vorlon-planet-killer').mapSize,m.mapSize);
 assert.ok(m.mapSize>hullModel('vorlon-dreadnought-v2-2e-sf').mapSize);
});

test('all five Battle Destroyer family hulls and both prepared petal poses use Frigate scale',()=>{
 for(const id of ['vorlon-battle-destroyer-v2-2e-sf','vorlon-destroyer-escort-v2-2e-sf','vorlon-scout-v2-2e-sf','vorlon-light-carrier-v2-2e-sf','vorlon-heavy-destroyer-v1-2e-wa']){
  const h=HULL_PROFILES.find(x=>x.id===id);assert.ok(h,id);assert.equal(h.class,'heavy_combat');
  for(const open of [false,true]){
   const model=tacticalHullModel({public_state:{libraryId:id,damage:{vorlonPetalsOpen:open}}});
   assert.equal(model.visualSizeCategory,'frigate',id);assert.equal(model.mapSize,8.75,id);assert.equal(model.previewSize,17.5,id);
  }
  assert.equal(SHOWCASE_MODELS.find(x=>x.id===id).previewSize,17.5,id);
 }
 for(const id of ['vorlon-battle-destroyer','vorlon-battle-destroyer-open']){
  const m=PREPARED_SHIP_MODELS.find(x=>x.id===id);assert.equal(m.visualSizeCategory,'frigate',id);assert.equal(m.mapSize,8.75,id);assert.equal(m.previewSize,17.5,id);
 }
});
test('all First One fighter assets, including open petals, retain standard per-craft size',()=>{
 for(const id of ['vorlon-heavy-fighter','vorlon-heavy-fighter-open','shadow-fighter']){
  const m=PREPARED_SHIP_MODELS.find(x=>x.id===id);assert.ok(m,id);assert.equal(m.visualSizeCategory,'fighter',id);assert.equal(m.mapSize,1.75,id);assert.equal(m.previewSize,3.5,id);
 }
 for(const petals of [false,true]){
  const m=tacticalFighterModel({flightType:'vorlon-heavy-fighter-v2-2e-sf',vorlonPetalsOpen:petals});assert.equal(m.mapSize,1.75);assert.equal(m.previewSize,3.5);
 }
 assert.equal(hullModel('vorlon-strike-cruiser-v1-2e-wa').mapSize,17.5);
});

test('newly registered historical Centauri families have explicit visual sizes, inherited by dated refits and variants',()=>{
 const rows=visualSizeCatalogue(HULL_PROFILES),byId=new Map(rows.map(x=>[x.id,x]));
 for(const [family,category,ids] of [
  ['tacit','destroyer',['tacit-v3-2e-wcr','tacit-v3-2e-wcr-1990','taras-v1-2e-v6']],
  ['celerian','cruiser',['celerian-v4-2e-wcr','celerian-v4-2e-wcr-1975','celerian-v4-2e-wcr-2007','kasta-v3-2e-wcr','kasta-v3-2e-wcr-2007','nalor-v3-2e-wcr','nalor-v3-2e-wcr-1975']],
  ['optine','battlecruiser',['optine-v3-2e-wcr','optine-v3-2e-wcr-1966','optine-v3-2e-wcr-2005','valtor-v3-2e-wcr','valtor-v3-2e-wcr-1966']],
  ['centaurum','battleship',['centaurum-v2-2e-wcr','centaurum-v2-2e-wcr-2005']],
  ['sakar','cruiser',['sakar-v3-2e-wcr','sakar-v3-2e-wcr-1980']],
  ['talvan','cruiser',['talvan-v2-2e-wcr','talvan-v2-2e-wcr-1990','talvan-v2-2e-wcr-2006']]
 ]){
  assert.equal(VISUAL_HULL_FAMILIES['centauri-'+family],category);
  for(const slug of ids){const id='centauri-'+slug;assert.equal(byId.get(id)?.category,category,id);assert.equal(byId.get(id)?.size,STANDARD_VISUAL_SIZES[category],id);}
 }
});

test('Super-Heavy Fighter size is reusable across factions without extra First One scaling',()=>{
 for(const faction of ['Earth Alliance','Centauri Republic','Minbari','Vorlon Empire','Shadows']){const f={id:'test-fighter',faction,class:'super-heavy fighter',fighterCount:1};assert.equal(visualSizeFor(f,{kind:'fighter'}),STANDARD_VISUAL_SIZES.superheavyFighter);}
 assert.equal(visualSizeFor({id:'unknown',name:'Superheavy Fighter'},{kind:'fighter'}),STANDARD_VISUAL_SIZES.fighter);
 for(const id of ['vorlon-assault-fighter','vorlon-assault-fighter-open']){const m=PREPARED_SHIP_MODELS.find(x=>x.id===id);assert.ok(m,id);assert.equal(m.visualSizeCategory,'superheavyFighter');assert.equal(m.mapSize,2.275);assert.equal(m.previewSize,4.55);}
});

test('owner-approved Minbari structure and ramming audit fixes visual sizes across all reviewed hulls',()=>{
 const groups=[
  ['battlecruiser',125,['drala-fi-v1-r1','shargoti-v2-2e-sf']],
  ['heavyCruiser',100,['sharlin-v3-2e-sf','grey-sharlin-v2-2e-sf','sharzha-v1-2e-babcom','sharaal-v2-2e-sf']],
  ['cruiser',80,['neshatan-v2-2e-sf','neshati-v1-r1','tigarin-v4-2e-v4','tigara-v2-2e-sf','leshath-v2-2e-sf']],
  ['lightCruiser',60,['troligan-v2-2e-sf','trolata-v4-2e-v4']],
  ['frigate',40,['tinashi-v3-2e-sf','shantavi-v2-2e-sf','ashinta-v2-2e-sf','letann-v2-2e-sf2','esharan-v2-2e-sf','ashinar-v1-2e-babcom','ashinar-v1-2e-babcom-2067','tinshara-v1-2e-babcom','tinshara-v1-2e-babcom-2053']],
  ['destroyer',30,['morshin-v2-2e-sf','rogata-v2-2e-sf','rolentha-v2-2e-sf2','retlata-v2-2e-sf2']],
  ['patrol',20,['rolatha-v1-2e-rp2','black-star-ii-v1-2e-g','white-star-command-v2-2e-sf','white-star-v3-2e-sf','white-star-scout-v15-r1','torotha-v2-2e-sf','torotha-upgraded-v1-r1','tradana-v1-2e-s3','shaveen-v1-2e-rpp','shaveen-police-leader-v3-2e-v4','blue-dwarf-v1-4-r1']],
  ['satellite',20,['sheganna-v2-2e-sf']]
 ];
 const rows=new Map(visualSizeCatalogue(HULL_PROFILES).map(row=>[row.id,row]));
 for(const [category,percent,slugs] of groups)for(const slug of slugs){
  const id='minbari-'+slug,row=rows.get(id);
  assert.ok(row,id);
  assert.equal(row.category,category,id);
  assert.equal(row.size.percent,percent,id);
  if(row.size.provisional){assert.equal(category,'satellite',id);continue;}
  const map=tacticalHullModel({public_state:{libraryId:id}}),model=hullModel(id);
  for(const m of [map,model]){
   assert.equal(m.visualSizeCategory,category,id);
   assert.equal(m.mapSize,17.5*percent/100,id);
   assert.equal(m.previewSize,35*percent/100,id);
  }
  const viewer=SHOWCASE_MODELS.find(m=>m.id===id);
  if(viewer)assert.equal(viewer.previewSize,model.previewSize,id);
 }
});
