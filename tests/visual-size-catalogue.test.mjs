import test from 'node:test';
import assert from 'node:assert/strict';
import {STANDARD_VISUAL_SIZES,VISUAL_HULL_FAMILIES,visualSizeFor,visualSizeCatalogue} from '../shared/visual-size-catalogue.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
test('visual size targets retain the agreed linear proportions',()=>{
 for(const [id,percent,map,preview] of [['fighter',12,1.68,3.36],['shuttle',20,2.8,5.6],['destroyer',35,4.9,9.8],['cruiser',100,14,28],['battlecruiser',150,21,42]])assert.deepEqual([STANDARD_VISUAL_SIZES[id].percent,STANDARD_VISUAL_SIZES[id].mapSize,STANDARD_VISUAL_SIZES[id].previewSize],[percent,map,preview]);
 for(const key of Object.values(VISUAL_HULL_FAMILIES))assert.ok(STANDARD_VISUAL_SIZES[key],key);
});
test('registered hull catalogue assigns every current hull and preserves variants',()=>{
 const rows=visualSizeCatalogue(HULL_PROFILES),missing=rows.filter(r=>!r.size);
 assert.deepEqual(missing.map(r=>r.id),[]);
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
