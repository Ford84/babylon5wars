import test from 'node:test';
import assert from 'node:assert/strict';
import {STANDARD_VISUAL_SIZES,FIRST_ONE_VISUAL_SIZES,firstOneVisualRace,shadowVisualRace,VISUAL_HULL_FAMILIES,visualSizeFor,visualSizeCatalogue,visualSizeDecision,legacyVisualSizeFor,rammingVisualPercent,RAMMING_VISUAL_BANDS} from '../shared/visual-size-catalogue.mjs';
import {HULL_PROFILES,hullProfile} from '../shared/hull-registry.mjs';
import {OUTPOST_ID,outpostScenarioId} from '../shared/shadow-outpost.mjs';
import {buildVisualSizeAudit,auditCsv} from '../scripts/audit-visual-sizes.mjs';
import {isLightCombatVessel} from '../shared/reactor-survival.mjs';
import {shipDisplayName} from '../shared/ship-races.mjs';
import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import {hullModel,fighterModel,SMALL_CRAFT_ASSETS,SHOWCASE_MODELS,PREPARED_SHIP_MODELS,activeFighterSlots,glbPreviewExtent,showcaseFormation,tacticalHullModel,tacticalFighterModel,showcaseOpenPetalModel} from '../shared/ship-assets.mjs';
test('visual size targets retain the agreed linear proportions',()=>{
 for(const [id,percent,map,preview] of [['fighter',10,1.75,3.5],['superheavyFighter',13,2.275,4.55],['shuttle',15,2.625,5.25],['patrol',20,3.5,7],['destroyer',30,5.25,10.5],['frigate',40,7,14],['lightCruiser',60,10.5,21],['cruiser',80,14,28],['heavyCruiser',100,17.5,35],['battlecruiser',125,21.875,43.75],['battleship',150,26.25,52.5],['superheavy',175,30.625,61.25],['planetKiller',250,43.75,87.5]])assert.deepEqual([STANDARD_VISUAL_SIZES[id].percent,STANDARD_VISUAL_SIZES[id].mapSize,STANDARD_VISUAL_SIZES[id].previewSize],[percent,map,preview]);
 for(const key of Object.values(VISUAL_HULL_FAMILIES))assert.ok(STANDARD_VISUAL_SIZES[key],key);
});
const newShadowCapitalSizes=new Map([['shadow-carrier-v2-2e-sf',125],['shadow-carrier-v2-2e-sf-primordial',125],['shadow-dreadnought-v2-2e-sf',100],['shadow-dreadnought-v2-2e-sf-primordial',100],['shadow-patrol-cruiser-v1-2e-wa',80],['shadow-patrol-cruiser-v1-2e-wa-primordial',80],['shadow-battle-cruiser-v1-2e-wa',200]]);
// Reviewed refits preserve the parent's approved exception, not the old mesh-based fallback.
const approvedShadowCapitalSize=h=>newShadowCapitalSizes.get(h.id)??newShadowCapitalSizes.get(h.historicalRefitOf);
test('registered hull catalogue assigns every current hull and sizes equal-factor variants consistently',()=>{
 const rows=visualSizeCatalogue(HULL_PROFILES),missing=rows.filter(r=>!r.size);
 assert.deepEqual(missing.map(r=>r.id).sort(),[]);
 assert.equal(rows.find(r=>r.id==='vorlon-battle-destroyer-v2-2e-sf')?.size?.percent,62.5);
 assert.equal(rows.find(r=>r.id==='earth-tethys-v2-2e-sf')?.size?.id,'patrol');
 assert.equal(rows.find(r=>r.id==='earth-omega-v3-2e-sf')?.size?.percent,90);
 const byId=new Map(rows.map(r=>[r.id,r]));
 for(const [id,parent] of [['centauri-privateer-alzara-v1-2e-rp2','centauri-altarian-v2-2e-sf'],['centauri-plasma-kutai-v1-2e-s5','centauri-kutai-v2-2e-sf'],['minbari-letann-v2-2e-sf2','minbari-tinashi-v3-2e-sf'],['narn-gquonth-v2-2e-sf','narn-gquan-v3-2e-sf']]){const a=HULL_PROFILES.find(h=>h.id===id),b=HULL_PROFILES.find(h=>h.id===parent);assert.ok(a&&b,id);if(a.rammingFactor===b.rammingFactor)assert.equal(byId.get(id)?.size,byId.get(parent)?.size,id);}
 for(const fighter of FIGHTER_CATALOG)assert.equal(visualSizeFor(fighter,{kind:'fighter'}).percent,/^super[- ]?heavy fighter$/i.test(fighter.class)?13:10);
 assert.equal(visualSizeFor({}, {kind:'shuttle'}).percent,15);
 assert.equal(visualSizeFor({id:'unknown',name:'Cruiser'}),null);
});
test('Shadow ships use approved effective linear sizes, with fighters unchanged',()=>{
 for(const [slug,percent,folder] of [['shadow-fighter',10,'fighters'],['shadow-scout-destroyer',37.5,'ships'],['shadow-patrol-cruiser',80,'ships'],['shadow-cruiser',100,'ships'],['shadow-double-cruiser',100,'ships'],['shadow-battle-cruiser',200,'ships']])assert.equal(visualSizeFor({id:slug,url:'/models/'+folder+'/'+slug+'.glb.gz',sheetPending:true}).percent,percent);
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
  const cruiser=models.find(m=>m.id===(models===SHOWCASE_MODELS?'shadow-cruiser-v2-2e-sf':'shadow-cruiser')),double=models.find(m=>m.id===(models===SHOWCASE_MODELS?'shadow-dreadnought-v2-2e-sf':'shadow-double-cruiser'));
  assert.ok(cruiser&&double);
  if(models===PREPARED_SHIP_MODELS){assert.equal(double.visualSizeCategory,'cruiser');assert.equal(double.mapSize,17.5);assert.equal(double.previewSize,35);assert.equal(double.mapSize,cruiser.mapSize);assert.equal(double.previewSize,cruiser.previewSize);}
  else{assert.equal(double.visualSizeCategory,'cruiser');assert.equal(double.mapSize,17.5);assert.equal(double.previewSize,35);assert.equal(double.url,cruiser.url);assert.equal(double.assembly.length,2);assert.ok(!models.some(m=>m.id==='shadow-double-cruiser'));}
  assert.equal(showcaseFormation(double).length,1);
  for(const m of models.filter(m=>m.faction==='Shadows')){
   // The reviewed Outpost is a stationary installation, not a mobile hull.
   // Its provisional category must not override its configured model extent.
   if(m.id===OUTPOST_ID||m.id==='shadow-regeneration-outpost'){
    assert.equal(m.id,models===SHOWCASE_MODELS?OUTPOST_ID:'shadow-regeneration-outpost');assert.equal(m.format,'glb-gzip');
    assert.equal(m.url,'/models/ships/shadow-regeneration-outpost.glb.gz');assert.equal(m.mapSize,42);assert.equal(m.previewSize,84);
    assert.equal(visualSizeDecision(hullProfile(OUTPOST_ID)).size,STANDARD_VISUAL_SIZES.starbase);
    assert.equal(m.visualSizeCategory,undefined);assert.equal(m.visualSizeSource,'installation');assert.equal(m.visualSizeNeedsReview,true);
   }else assert.ok(m.visualSizeCategory,m.id);
  }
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
 const light=hullModel('vorlon-light-cruiser-v2-2e-sf');assert.equal(light.mapSize,15.3125);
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

test('Vorlon Battle Destroyer variants use their original factors, and both petal poses retain the calculated extent',()=>{
 for(const [id,base] of [
  ['vorlon-battle-destroyer-v2-2e-sf',50],
  ['vorlon-destroyer-escort-v2-2e-sf',50],
  ['vorlon-scout-v2-2e-sf',50],
  ['vorlon-light-carrier-v2-2e-sf',50],
  ['vorlon-heavy-destroyer-v1-2e-wa',55]
 ]){
  const h=HULL_PROFILES.find(x=>x.id===id);assert.ok(h,id);assert.equal(h.class,'heavy_combat');
  const percent=base*1.25,map=17.5*percent/100,preview=35*percent/100;
  for(const open of [false,true]){
   const model=tacticalHullModel({public_state:{libraryId:id,damage:{vorlonPetalsOpen:open}}});
   assert.equal(model.visualSizeCategory,'size-'+base,id);assert.equal(model.mapSize,map,id);assert.equal(model.previewSize,preview,id);
  }
  assert.equal(SHOWCASE_MODELS.find(x=>x.id===id).previewSize,preview,id);
 }
 for(const id of ['vorlon-battle-destroyer','vorlon-battle-destroyer-open']){
  const m=PREPARED_SHIP_MODELS.find(x=>x.id===id);assert.equal(m.visualSizeCategory,'size-50',id);assert.equal(m.mapSize,10.9375,id);assert.equal(m.previewSize,21.875,id);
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

test('historical Centauri refits use their original ramming factors',()=>{
 const rows=visualSizeCatalogue(HULL_PROFILES),byId=new Map(rows.map(x=>[x.id,x]));
 for(const [family,percent,ids] of [
  ['tacit',30,['tacit-v3-2e-wcr','tacit-v3-2e-wcr-1990','taras-v1-2e-v6']],
  ['celerian',50,['celerian-v4-2e-wcr','celerian-v4-2e-wcr-1975','celerian-v4-2e-wcr-2007','kasta-v3-2e-wcr','kasta-v3-2e-wcr-2007','nalor-v3-2e-wcr','nalor-v3-2e-wcr-1975']],
  ['optine',50,['optine-v3-2e-wcr','optine-v3-2e-wcr-1966','optine-v3-2e-wcr-2005','valtor-v3-2e-wcr','valtor-v3-2e-wcr-1966']],
  ['centaurum',70,['centaurum-v2-2e-wcr','centaurum-v2-2e-wcr-2005']],
  ['sakar',70,['sakar-v3-2e-wcr','sakar-v3-2e-wcr-1980']],
  ['talvan',60,['talvan-v2-2e-wcr','talvan-v2-2e-wcr-1990','talvan-v2-2e-wcr-2006']]
 ]){
  assert.ok(VISUAL_HULL_FAMILIES['centauri-'+family],family);
  for(const slug of ids){const id='centauri-'+slug;assert.equal(byId.get(id)?.size?.percent,percent,id);assert.equal(byId.get(id)?.source,'ramming-factor',id);}
 }
});

test('Super-Heavy Fighter size is reusable across factions without extra First One scaling',()=>{
 for(const faction of ['Earth Alliance','Centauri Republic','Minbari','Vorlon Empire','Shadows']){const f={id:'test-fighter',faction,class:'super-heavy fighter',fighterCount:1};assert.equal(visualSizeFor(f,{kind:'fighter'}),STANDARD_VISUAL_SIZES.superheavyFighter);}
 assert.equal(visualSizeFor({id:'unknown',name:'Superheavy Fighter'},{kind:'fighter'}),STANDARD_VISUAL_SIZES.fighter);
 for(const id of ['vorlon-assault-fighter','vorlon-assault-fighter-open']){const m=PREPARED_SHIP_MODELS.find(x=>x.id===id);assert.ok(m,id);assert.equal(m.visualSizeCategory,'superheavyFighter');assert.equal(m.mapSize,2.275);assert.equal(m.previewSize,4.55);}
});

test('Minbari reference hulls and reviewed sizes remain stable except the three 70% cruiser adjustments',()=>{
 const groups=[
  ['battlecruiser',125,['drala-fi-v1-r1','shargoti-v2-2e-sf']],
  ['heavyCruiser',100,['sharlin-v3-2e-sf','grey-sharlin-v2-2e-sf','sharzha-v1-2e-babcom','sharaal-v2-2e-sf']],
  ['cruiser',80,['neshatan-v2-2e-sf','neshati-v1-r1']],
  ['size-70',70,['tigarin-v4-2e-v4','tigara-v2-2e-sf','leshath-v2-2e-sf']],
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

test('all 32 ramming bands are exact at both boundaries, with monotonic uncapped extension',()=>{
 const expected=[[100,20],[115,25],[140,30],[165,35],[190,40],[215,45],[235,50],[245,55],[270,60],[285,65],[310,70],[335,75],[355,80],[375,85],[395,90],[420,95],[449,100],[459,105],[469,110],[479,115],[489,120],[509,125],[529,130],[549,135],[569,140],[589,145],[609,150],[629,155],[649,160],[669,165],[689,170],[709,175]];
 assert.deepEqual(RAMMING_VISUAL_BANDS,expected);
 let lower=1;
 for(const [upper,percent] of expected){
  for(const factor of [lower,upper]){
   assert.equal(rammingVisualPercent(factor),percent);
   const s=visualSizeFor({id:'new-race-hull',faction:'New Race',rammingFactor:factor});
   assert.deepEqual([s.percent,s.mapSize,s.previewSize],[percent,17.5*percent/100,35*percent/100]);
  }
  lower=upper+1;
 }
 for(const [factor,percent] of [[710,180],[729,180],[730,185],[1000,250]])assert.equal(rammingVisualPercent(factor),percent);
 for(const bad of [null,undefined,0,-1,NaN,Infinity,'360',1.5])assert.equal(rammingVisualPercent(bad),null);
});
test('universal sizing is driven by the original hull factor, not damage, hull name, class or shared mesh',()=>{
 const parent={id:'new-parent',faction:'New Race',rammingFactor:360};
 const child={id:'new-variant',variantOf:parent.id,faction:parent.faction,name:'Battleship',class:'capital',rammingFactor:300,modelUrl:'/models/ships/vorlon-heavy-cruiser.glb.gz',damage:{rammingFactor:10}};
 const lookup=id=>id===parent.id?parent:null;
 assert.equal(visualSizeFor(parent).percent,85);
 assert.equal(visualSizeFor(child,{lookup}).percent,70);
 assert.equal(visualSizeFor({...child,faction:'Vorlon Empire'},{lookup}).percent,87.5);
 assert.equal(visualSizeDecision({...child,faction:'Shadows'},{lookup}).source,'shadow-manual-review');
 assert.equal(visualSizeFor({...child,rammingFactor:undefined},{lookup}),null);
 assert.equal(visualSizeDecision({id:'centauri-primus',rammingFactor:0}).source,'legacy-fallback');
 assert.equal(visualSizeDecision({id:'centauri-primus',rammingFactor:0}).needsReview,true);
 assert.equal(visualSizeDecision({id:'no-scs'}).source,'missing-data');
 assert.equal(visualSizeDecision({id:'new-osat',class:'osat',rammingFactor:400}).size.id,'satellite');
 assert.equal(visualSizeDecision({id:'new-station',class:'enormous',sourceMechanics:[{id:'stationary-platform'}],rammingFactor:900}).size.provisional,true);
});
test('all current hulls use source factors or documented exceptions, with no unintended Shadow resizing',()=>{
 const lookup=id=>HULL_PROFILES.find(h=>h.id===id);
 for(const h of HULL_PROFILES){
  const d=visualSizeDecision(h,{lookup}),before=legacyVisualSizeFor(h,{lookup});
  assert.ok(d.size,h.id);
  if(approvedShadowCapitalSize(h)!==undefined){assert.equal(d.source,'approved-shadow',h.id);assert.equal(d.needsReview,false,h.id);assert.equal(d.size.percent,approvedShadowCapitalSize(h),h.id);}
  if(d.source==='ramming-factor'){
   assert.equal(d.size.percent,rammingVisualPercent(h.rammingFactor)*(firstOneVisualRace(h)?1.25:1),h.id);
   assert.equal(d.needsReview,false,h.id);
  }else if(['approved-shadow','approved-planet-killer','installation','legacy-fallback'].includes(d.source)&&before&&approvedShadowCapitalSize(h)===undefined){
   assert.deepEqual(d.size,before,h.id);
  }
  if(shadowVisualRace(h)&&before&&approvedShadowCapitalSize(h)===undefined)assert.deepEqual(d.size,before,h.id);
  if(d.source==='legacy-fallback')assert.equal(d.needsReview,true,h.id);
  const model=hullModel(h.id);
  assert.equal(model.visualSizeSource,d.source,h.id);
  assert.equal(model.visualSizeNeedsReview,d.needsReview,h.id);
 }
});
test('specific Centauri hulls and the legacy Vorchar viewer alias use the approved new sizes',()=>{
 for(const [family,percent] of [['garut',175],['octurion',85],['centaurum',70],['primus',60],['centurion',60],['balvarin',55],['optine',50],['altarian',45],['covran',40],['kutai',35],['vorchan',30],['vorchar',30],['mograth',20]]){
  const h=HULL_PROFILES.find(h=>h.id.startsWith('centauri-'+family+'-v'));assert.ok(h,family);
  assert.equal(hullModel(h.id).visualSizePercent,percent,h.id);
 }
 assert.equal(SHOWCASE_MODELS.find(m=>m.id==='vorchar').visualSizePercent,30);
});

test('fleet audit is complete, preserves provisional installations and reports original statistics',()=>{
 const report=buildVisualSizeAudit(),hulls=report.rows.filter(r=>!r.assetOnly);
 assert.equal(report.summary.registeredHulls,HULL_PROFILES.length);
 assert.equal(hulls.length,HULL_PROFILES.length);
 assert.equal(new Set(hulls.map(r=>r.id)).size,HULL_PROFILES.length);
 assert.equal(report.summary.changed+report.summary.unchanged+report.summary.newOrUnclassified,HULL_PROFILES.length);
 const octurion=hulls.find(r=>r.id==='centauri-octurion-v2-2e-sf');
 assert.deepEqual([octurion.structurePoints,octurion.rammingFactor,octurion.previousPercent,octurion.proposedPercent,octurion.deltaPercentagePoints,octurion.mapSize,octurion.viewerSize],[356,360,150,85,-65,14.875,29.75]);
 const starbase=hulls.find(r=>r.id==='centauri-kraken-v2-2e-sf');
 assert.equal(starbase.source,'installation');assert.equal(starbase.needsReview,true);
 const shadow=report.rows.find(r=>r.id==='shadow-cruiser');
 assert.ok(shadow.assetOnly);assert.equal(shadow.source,'approved-shadow');assert.equal(shadow.proposedPercent,100);
 assert.ok(shadow.warnings.some(w=>w.includes('No valid original ramming factor')));
 assert.equal(shadow.calculatedBasePercent,null);
 const pose=report.rows.find(r=>r.id==='vorlon-battle-destroyer-open');
 assert.deepEqual([pose.rammingFactor,pose.previousPercent,pose.proposedPercent,pose.mapSize,pose.viewerSize,pose.source],[220,50,62.5,10.9375,21.875,'ramming-factor']);
 const csv=auditCsv(report);assert.ok(csv.startsWith('"id","name","faction"'));assert.ok(csv.includes('centauri-octurion-v2-2e-sf'));
});
test('a source-backed ship cannot accidentally inherit the size of a borrowed fighter or First One mesh',()=>{
 const ship={id:'new-conventional',faction:'Centauri Republic',rammingFactor:300,modelUrl:'/models/fighters/vorlon-heavy-fighter.glb.gz'};
 assert.equal(visualSizeFor(ship).percent,70);
 assert.equal(visualSizeFor({...ship,faction:'Vorlon Empire',modelUrl:'/models/ships/vorlon-destroyer.glb.gz'}).percent,87.5);
});

test('every Vorlon mobile SCS follows its own original factor except the protected Planet-Killer',()=>{
 const expected=[
 ['dreadnought-v2-2e-sf',520,162.5],
 ['heavy-cruiser-v2-2e-sf',380,112.5],
 ['heavy-carrier-v2-2e-sf',380,112.5],
 ['strike-cruiser-v1-2e-wa',350,100],
 ['light-cruiser-v2-2e-sf',300,87.5],
 ['heavy-destroyer-v1-2e-wa',240,68.75],
 ['battle-destroyer-v2-2e-sf',220,62.5],
 ['destroyer-escort-v2-2e-sf',220,62.5],
 ['scout-v2-2e-sf',220,62.5],
 ['light-carrier-v2-2e-sf',220,62.5],
 ['transport-v2-2e-sf',90,25],
 ['planet-killer-v2-2e-sf',1200,312.5]
 ];
 for(const [slug,ram,percent] of expected){
  const id='vorlon-'+slug,h=HULL_PROFILES.find(x=>x.id===id);assert.ok(h,id);assert.equal(h.rammingFactor,ram,id);
  const m=hullModel(id);assert.equal(m.visualSizePercent,percent,id);
  assert.equal(m.mapSize,17.5*percent/100,id);assert.equal(m.previewSize,35*percent/100,id);
  assert.equal(m.visualSizeSource,slug.startsWith('planet-killer')?'approved-planet-killer':'ramming-factor',id);
  assert.equal(SHOWCASE_MODELS.find(x=>x.id===id).previewSize,m.previewSize,id);
 }
 for(const [id,percent] of [['battle-destroyer',62.5],['battle-destroyer-open',62.5],['light-cruiser',87.5],['heavy-cruiser',112.5],['transport',25],['transport-open',25],['dreadnought',162.5],['planet-killer',312.5]]){
  assert.equal(PREPARED_SHIP_MODELS.find(m=>m.id==='vorlon-'+id).visualSizePercent,percent,id);
 }
});
test('Shadow manual sizes survive any source ramming factor; unknown families require explicit approval',()=>{
 const expected=[['fighter',10],['scout-destroyer',37.5],['patrol-cruiser',80],['cruiser',100],['double-cruiser',100],['battle-cruiser',200]];
 for(const [slug,percent] of expected){
  const id='shadow-'+slug;
  for(const ram of [1,80,140,1200]){
   const h={id:id+'-v1-2e-sf',faction:'Shadows',rammingFactor:ram};
   assert.equal(visualSizeFor(h).percent,percent,id);
  }
  const prepared=PREPARED_SHIP_MODELS.find(x=>x.id===id);assert.ok(prepared,id);
  // Registration replaces the prepared showcase entry with the source hull.
  // Both the prepared Double Cruiser and registered Dreadnought use the Cruiser extent.
  const showcaseId=slug==='patrol-cruiser'?'shadow-patrol-cruiser-v1-2e-wa':slug==='scout-destroyer'?'shadow-destroyer-v2-2e-sf':slug==='cruiser'?'shadow-cruiser-v2-2e-sf':slug==='double-cruiser'?'shadow-dreadnought-v2-2e-sf':slug==='battle-cruiser'?'shadow-battle-cruiser-v1-2e-wa':id;
  const showcase=SHOWCASE_MODELS.find(x=>x.id===showcaseId);assert.ok(showcase,showcaseId);
  assert.equal(showcase.url,prepared.url,showcaseId);
  if(['patrol-cruiser','scout-destroyer','cruiser','double-cruiser','battle-cruiser'].includes(slug)){
   assert.equal(HULL_PROFILES.find(h=>h.id===showcaseId)?.selectable,true);
   assert.equal(SHOWCASE_MODELS.some(x=>x.id===id),false,'Registered source hull must replace its prepared showcase duplicate');
   assert.equal(SHOWCASE_MODELS.filter(x=>x.id===showcaseId).length,1);
  }
  const variants=slug==='scout-destroyer'?['shadow-scout-v2-2e-sf','shadow-strike-destroyer-v4-2e-v4'].map(id=>{const m=SHOWCASE_MODELS.find(x=>x.id===id);assert.ok(m,id);assert.equal(m.url,prepared.url,id);assert.ok(HULL_PROFILES.find(h=>h.id===id)?.selectable,id);return m;}):[];
  for(const m of [prepared,showcase,...variants]){
   const approvedPercent=percent;
   assert.equal(m.visualSizePercent,approvedPercent,m.id);
   assert.equal(m.mapSize,17.5*approvedPercent/100,m.id);assert.equal(m.previewSize,35*approvedPercent/100,m.id);
  }
  if(slug==='double-cruiser'){
   const primordial=SHOWCASE_MODELS.find(m=>m.id==='shadow-dreadnought-v2-2e-sf-primordial');
   assert.ok(primordial);assert.equal(primordial.url,prepared.url);assert.equal(primordial.visualSizePercent,100);
   assert.equal(primordial.mapSize,showcase.mapSize);assert.equal(primordial.previewSize,showcase.previewSize);
   for(const id of ['shadow-carrier-v2-2e-sf','shadow-carrier-v2-2e-sf-primordial']){
    const carrier=hullModel(id),viewer=SHOWCASE_MODELS.find(m=>m.id===id);
    assert.equal(carrier.url,'/models/ships/shadow-cruiser.glb.gz');
    assert.equal(carrier.visualSizePercent,125);assert.equal(carrier.mapSize,21.875);assert.equal(carrier.previewSize,43.75);
    assert.equal(tacticalHullModel({public_state:{libraryId:id}}).mapSize,21.875);assert.equal(viewer?.previewSize,43.75);
   }
  }
 }
 const unknown={id:'shadow-new-family-v1-2e-sf',faction:'Shadows',rammingFactor:500,modelUrl:'/models/ships/shadow-cruiser.glb.gz'};
 for(const h of [unknown,{...unknown,faction:undefined},{...unknown,id:'unknown',faction:'Shadow'},{...unknown,variantOf:'centauri-primus-v3-2e-sf'}]){
  const d=visualSizeDecision(h);assert.equal(d.size,null);assert.equal(d.source,'shadow-manual-review');assert.equal(d.needsReview,true);
 }
 assert.equal(visualSizeFor({...unknown,variantOf:'shadow-cruiser-v1-2e-sf'}).percent,100);
 assert.equal(visualSizeFor({...unknown,faction:'Minbari'}).percent,125);
});

test('all four Primordial source refits inherit the exact approved Ancient model size',()=>{
 const lookup=id=>HULL_PROFILES.find(h=>h.id===id);
 for(const h of HULL_PROFILES.filter(h=>h.primordialUpgrade?.baseHullId)){
  const parent=lookup(h.primordialUpgrade.baseHullId);assert.ok(parent,h.id);
  assert.deepEqual(visualSizeDecision(h,{lookup}).size,visualSizeDecision(parent,{lookup}).size,h.id);
  assert.equal(h.modelUrl,parent.modelUrl,h.id);
 }
});

test('Shadow Regeneration Outpost uses a provisional installation size, never ramming conversion',()=>{
 const source=hullProfile(OUTPOST_ID),priced=hullProfile(outpostScenarioId(5000));
 for(const h of [source,priced]){
  assert.ok(h);const d=visualSizeDecision(h);
  assert.equal(d.source,'installation');assert.equal(d.size,STANDARD_VISUAL_SIZES.starbase);
  assert.equal(d.needsReview,true);assert.equal(d.size.provisional,true);
  assert.equal(visualSizeFor({...h,rammingFactor:1200}),STANDARD_VISUAL_SIZES.starbase);
 }
 const model=hullModel(OUTPOST_ID);assert.equal(model.visualSizeSource,'installation');
 assert.equal(model.format,'glb-gzip');assert.equal(model.url,'/models/ships/shadow-regeneration-outpost.glb.gz');
 assert.equal(model.mapSize,42);assert.equal(model.previewSize,84);
 assert.equal(hullModel(outpostScenarioId(5000)).url,model.url);
 assert.equal(model.visualSizeNeedsReview,true);assert.equal(model.visualSizeCategory,undefined);
});
