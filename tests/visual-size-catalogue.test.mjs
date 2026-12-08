import test from 'node:test';
import assert from 'node:assert/strict';
import {STANDARD_VISUAL_SIZES,VISUAL_HULL_FAMILIES,visualSizeFor,visualSizeCatalogue} from '../shared/visual-size-catalogue.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import {hullModel,fighterModel,SMALL_CRAFT_ASSETS,SHOWCASE_MODELS,PREPARED_SHIP_MODELS,activeFighterSlots,glbPreviewExtent} from '../shared/ship-assets.mjs';
test('visual size targets retain the agreed linear proportions',()=>{
 for(const [id,percent,map,preview] of [['fighter',12,1.68,3.36],['shuttle',20,2.8,5.6],['destroyer',35,4.9,9.8],['cruiser',100,14,28],['battlecruiser',150,21,42]])assert.deepEqual([STANDARD_VISUAL_SIZES[id].percent,STANDARD_VISUAL_SIZES[id].mapSize,STANDARD_VISUAL_SIZES[id].previewSize],[percent,map,preview]);
 for(const key of Object.values(VISUAL_HULL_FAMILIES))assert.ok(STANDARD_VISUAL_SIZES[key],key);
});
test('registered hull catalogue assigns every current hull and preserves variants',()=>{
 const rows=visualSizeCatalogue(HULL_PROFILES),missing=rows.filter(r=>!r.size);
 assert.deepEqual(missing.map(r=>r.id),[]);
 assert.equal(rows.find(r=>r.id==='vorlon-battle-destroyer-v2-2e-sf')?.size?.id,'destroyer');
 assert.equal(rows.find(r=>r.id==='earth-tethys-v2-2e-sf')?.size?.id,'patrol');
 assert.equal(rows.find(r=>r.id==='earth-omega-v3-2e-sf')?.size?.id,'battlecruiser');
 const byId=new Map(rows.map(r=>[r.id,r]));
 for(const [id,parent] of [['centauri-privateer-alzara-v1-2e-rp2','centauri-altarian-v2-2e-sf'],['centauri-plasma-kutai-v1-2e-s5','centauri-kutai-v2-2e-sf'],['minbari-letann-v2-2e-sf2','minbari-tinashi-v3-2e-sf'],['narn-gquonth-v2-2e-sf','narn-gquan-v3-2e-sf']])assert.equal(byId.get(id)?.size,byId.get(parent)?.size,id);
 for(const fighter of FIGHTER_CATALOG)assert.equal(visualSizeFor(fighter,{kind:'fighter'}).percent,12);
 assert.equal(visualSizeFor({}, {kind:'shuttle'}).percent,20);
 assert.equal(visualSizeFor({id:'unknown',name:'Cruiser'}),null);
});
test('existing Shadow targets stay intact, including prepared model entries',()=>{
 for(const [slug,percent,folder] of [['shadow-fighter',12,'fighters'],['shadow-scout-destroyer',35,'ships'],['shadow-patrol-cruiser',70,'ships'],['shadow-cruiser',100,'ships'],['shadow-battle-cruiser',150,'ships']])assert.equal(visualSizeFor({id:slug,url:'/models/'+folder+'/'+slug+'.glb.gz',sheetPending:true}).percent,percent);
 assert.equal(visualSizeFor({id:'shadow-double-cruiser',url:'/models/ships/shadow-double-cruiser.glb.gz',sheetPending:true}),null);
});

test('runtime hull and preview entries use one catalogue, except provisional station sizes',()=>{
 const rows=visualSizeCatalogue(HULL_PROFILES);
 for(const row of rows){
  const actual=hullModel(row.id);assert.ok(actual,row.id);
  if(row.size.provisional){assert.equal(actual.visualSizeCategory,undefined,row.id);continue;}
  assert.equal(actual.mapSize,row.size.mapSize,row.id);assert.equal(actual.previewSize,row.size.previewSize,row.id);
  const viewer=SHOWCASE_MODELS.find(m=>m.id===row.id);if(viewer)assert.equal(viewer.previewSize,row.size.previewSize,row.id);
 }
 for(const f of FIGHTER_CATALOG){const model=fighterModel(f.id);assert.equal(model.mapSize,1.68,f.id);assert.equal(model.previewSize,3.36,f.id);assert.equal(model.formation.length,6);}
 for(const id of ['scion','larisi','earthPod','narnPod','minbariPod','minbariFlyer']){const m=SMALL_CRAFT_ASSETS[id];assert.equal(m.mapSize,2.8,id);assert.equal(m.previewSize,5.6,id);}
 for(const m of SHOWCASE_MODELS.filter(m=>m.visualSizeCategory)){assert.equal(glbPreviewExtent(m,{x:.25,y:.1,z:.2}),.25,m.id);}
 assert.deepEqual(activeFighterSlots({fighters:Array.from({length:6},(_,i)=>({slot:i+1,destroyed:i===2}))}),[1,2,4,5,6]);
 assert.equal(PREPARED_SHIP_MODELS.find(m=>m.id==='shadow-double-cruiser').visualSizeCategory,undefined);
});
