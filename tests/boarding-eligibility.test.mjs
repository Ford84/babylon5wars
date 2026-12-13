import test from 'node:test';
import assert from 'node:assert/strict';
import {BUILTIN_SHIP_CATALOG,listBuiltinShips} from '../shared/ship-catalog.mjs';
import {podLimit} from '../shared/boarding-rules.mjs';
import {podPurchaseLimit,boardingPurchase} from '../shared/breaching-pod-rules.mjs';

test('Centauri registered hulls retain their source-designated class limits in fleet setup and server rules',()=>{
 const expected={
  'centauri-vorchan-v3-2e-sf':1,'centauri-vorchar-v2-2e-sf':1,
  'centauri-demos-v3-2e-sf':1,'centauri-mograth-v2-2e-sf':1,
  'centauri-mogratti-v2-2e-sf':1,'centauri-maximus-v2-2e-sf':1,
  'centauri-centurion-v2-2e-sf':2,'centauri-covran-v2-2e-sf':2,
  'centauri-primus-v3-2e-sf':2,'centauri-secundus-v2-2e-sf':4,
  'centauri-primus-varla-prido':2,'centauri-mograth-churio':1,
  'centauri-kendari-v3-2e-wcr':2,'centauri-kendari-v3-2e-wcr-1966':2,'centauri-ventrus-v1-2e-v6':2,'centauri-ventrus-v1-2e-v6-2007':2,
  'centauri-altaron-v2-2e-v4':1,'centauri-accelerator-primus-v1-2e-s5':2,'centauri-accelerator-primus-v1-2e-s5-2206':2,'centauri-kendari-upgraded-v2-2e-sf2-2196':2,
  'centauri-emperors-transport-v2-2e-sf':2,'centauri-kendari-upgraded-v2-2e-sf2':2,'centauri-primus-maximus-v2-2e-v4':2,
  'centauri-amar-v2-2e-sf':1,'centauri-balvarin-v2-2e-sf':2,'centauri-balvarix-v2-2e-sf':2,'centauri-decurion-v2-2e-sf':4
 };
 const batch={
  'centauri-altarian-v2-2e-sf':1,'centauri-altarian-magnus-v2-2e-sf':1,
  'centauri-darkner-v2-2e-sf':1,'centauri-darmoti-v2-2e-sf':1,
  'centauri-elutarian-v2-2e-sf':1,'centauri-haven-v2-2e-sf':1,
  'centauri-kutai-v2-2e-sf':1,'centauri-octurion-v2-2e-sf':2,
  'centauri-sulust-v2-2e-sf':1,'centauri-vasachi-v2-2e-sf':1
 };
 if(BUILTIN_SHIP_CATALOG.some(h=>Object.hasOwn(batch,h.id)))Object.assign(expected,batch);
 // Additional source-backed hulls; LCVs and orbital satellites have no pod allowance.
 Object.assign(expected,{
  "centauri-phalanx-v2-2e-sf": 0,
  "centauri-javelin-v1-2e-rp2": 1,
  "centauri-jenas-v3-2e-wcr": 1,
  "centauri-lupa-escort-v2-2e-v4": 0,
  "centauri-lupa-matter-v2-2e-v4": 0,
  "centauri-lupa-particle-v2-2e-v4": 0,
  "centauri-lupa-plasma-v2-2e-v4": 0,
  "centauri-plasma-kutai-v1-2e-s5": 1,
  "centauri-plasma-kutai-v1-2e-s5-2206": 1,
  "centauri-privateer-mogortha-v1-2e-rp2": 1,
  "centauri-tatros-v3-2e-wcr": 1,
  "centauri-navask-v2-2e-wcr": 1,
  "centauri-navask-v2-2e-wcr-2002": 1,
  "centauri-privateer-alzara-v1-2e-rp2": 1,
  "centauri-privateer-lessara-v1-2e-rp2": 2,
  "centauri-balciron-v3-2e-wcr": 1,
  "centauri-balciron-v3-2e-wcr-1985": 1,
  "centauri-balciron-v3-2e-wcr-2005": 1,
  "centauri-balcirax-v3-2e-wcr": 1,
  "centauri-balsavor-v1-2e-v6": 1,
  "centauri-balsavor-v1-2e-v6-2005": 1,
  "centauri-varilon-v1-2e-v6": 1,
  "centauri-varilon-v1-2e-v6-2005": 1,
  "centauri-privateer-pillum-v1-2e-v6": 2,
  "centauri-lias-v2-2e-sf": 2,
  "centauri-dargan-v2-2e-sf": 2,
  // Source-backed classes from the reviewed WCR/S8 families and SF bases.
  // The registered Astur/Falenna records do not declare assaultShip; the
  // printed assault-shuttle bays alone do not set a troop designation.
  "centauri-astur-v2-2e-wcr": 2,
  "centauri-astur-v2-2e-wcr-1985": 2,
  "centauri-astur-v2-2e-wcr-2005": 2,
  "centauri-falenna-v2-2e-wcr": 1,
  "centauri-falenna-v2-2e-wcr-1975": 1,
  "centauri-garut-v3-2e-s8": 4,
  "centauri-garut-v3-2e-s8-2006": 4,
  "centauri-kraken-v2-2e-sf": 4,
  "centauri-marcanos-v2-2e-sf": 4,
  // WCR, Variants-6 and Showdowns-5 SCS class audit: 26 registered hulls/refits.
  "centauri-aurillia-v1-2e-v6": 2,
  "centauri-aurillia-v1-2e-v6-1985": 2,
  "centauri-aurillia-v1-2e-v6-2010": 2,
  "centauri-celerian-v4-2e-wcr": 2,
  "centauri-celerian-v4-2e-wcr-1975": 2,
  "centauri-celerian-v4-2e-wcr-2007": 2,
  "centauri-centaurum-v2-2e-wcr": 2,
  "centauri-centaurum-v2-2e-wcr-2005": 2,
  "centauri-falassa-v1-2e-v6": 1,
  "centauri-kasta-v3-2e-wcr": 2,
  "centauri-kasta-v3-2e-wcr-2007": 2,
  "centauri-nalor-v3-2e-wcr": 2,
  "centauri-nalor-v3-2e-wcr-1975": 2,
  "centauri-optine-v3-2e-wcr": 2,
  "centauri-optine-v3-2e-wcr-1966": 2,
  "centauri-optine-v3-2e-wcr-2005": 2,
  "centauri-sakar-v3-2e-wcr": 2,
  "centauri-sakar-v3-2e-wcr-1980": 2,
  "centauri-tacit-v3-2e-wcr": 1,
  "centauri-tacit-v3-2e-wcr-1990": 1,
  "centauri-talvan-v2-2e-wcr": 2,
  "centauri-talvan-v2-2e-wcr-1990": 2,
  "centauri-talvan-v2-2e-wcr-2006": 2,
  "centauri-taras-v1-2e-v6": 1,
  "centauri-valtor-v3-2e-wcr": 2,
  "centauri-valtor-v3-2e-wcr-1966": 2
});
 // Reviewed Phase 9A–9F records: class ceilings independent of replaceable hangar slots.
 Object.assign(expected,{
  "centauri-civilian-freighter-v1-2e-rp2": 1,
  "centauri-orto-v3-2e-wcr": 2,
  "centauri-virlisi-v3-2e-s8": 2,
  "centauri-armus-v2-2e-s8": 2,
  "centauri-asturias-v1-2e-v6": 2,
  "centauri-asturias-v1-2e-v6-2005": 2,
  "centauri-asturias-v1-2e-v6-2012": 2,
  "centauri-capit-v2-2e-s8": 2,
  "centauri-light-transport-armed-v1-2e-rp2": 0,
  "centauri-light-transport-v1-2e-rp2": 0,
  "centauri-strela-v3-2e-wcr": 2,
  "centauri-strela-v3-2e-wcr-2003": 2,
  "centauri-strela-v3-2e-wcr-2008": 2,
  "centauri-equata-v1-2e-v6": 2,
  "centauri-equata-v1-2e-v6-2008": 2,
  "centauri-centaurum-upgraded-v1-2e-s5": 2,
  "centauri-optine-upgraded-v1-2e-s5": 2,
  "centauri-talvan-upgraded-v1-2e-s5": 2,
  "centauri-daverous-v2-2e-wcr": 4,
  "centauri-legion-a-v2-2e-wcr": 0,
  "centauri-legion-b-v2-2e-wcr": 0,
  "centauri-worthus-v2-2e-wcr": 4,
  "centauri-privateer-cestus-v1-2e-v6": 1,
  "centauri-privateer-dux-v1-2e-v6": 2
});
 const cargoOnly=new Set(['centauri-civilian-freighter-v1-2e-rp2','centauri-armus-v2-2e-s8','centauri-capit-v2-2e-s8']);
 const publicShips=listBuiltinShips();
 for(const hull of BUILTIN_SHIP_CATALOG.filter(h=>h.faction==='Centauri Republic')){
  assert.ok(Object.hasOwn(expected,hull.id),'Review newly registered Centauri hull: '+hull.id);
  const publicHull=publicShips.find(h=>h.id===hull.id),limit=expected[hull.id];
  assert.equal(podLimit(hull),limit,hull.id);
  assert.equal(podPurchaseLimit(publicHull),limit,hull.id+' public catalogue');
  assert.equal(hull.assaultShip===true,['centauri-secundus-v2-2e-sf','centauri-decurion-v2-2e-sf'].includes(hull.id));
  assert.equal(publicHull.assaultShip===true,hull.assaultShip===true);
  if(hull.id==='centauri-lias-v2-2e-sf'){assert.equal(boardingPurchase(hull,{}).count,0);assert.throws(()=>boardingPurchase(hull,{shuttles:1}));continue;}
  if(cargoOnly.has(hull.id)){
   for(const record of [hull,publicHull]){assert.equal(boardingPurchase(record,{}).count,0);for(const slot of ['shuttles','fighters','assault','dedicated'])assert.throws(()=>boardingPurchase(record,{[slot]:1}),undefined,hull.id+' '+slot);}
   continue;
  }
  if(hull.id==='centauri-orto-v3-2e-wcr'){
   for(const record of [hull,publicHull]){assert.equal(boardingPurchase(record,{assault:2}).count,2);assert.throws(()=>boardingPurchase(record,{assault:3}));assert.throws(()=>boardingPurchase(record,{shuttles:1}));}
   continue;
  }
  const selection=hull.hangar?.breachingPods?{dedicated:Math.min(limit,hull.hangar.breachingPods),assault:Math.max(0,limit-hull.hangar.breachingPods)}:hull.assaultShip?{assault:limit}:{shuttles:Math.min(limit,hull.hangar.shuttles),fighters:Math.max(0,limit-hull.hangar.shuttles)};
  assert.equal(boardingPurchase(hull,selection).count,limit,hull.id);
  assert.equal(boardingPurchase(publicHull,selection).count,limit,hull.id+' public catalogue');
  assert.throws(()=>boardingPurchase(hull,hull.assaultShip?{assault:limit+1}:{shuttles:limit+1}));
 }
 assert.equal(BUILTIN_SHIP_CATALOG.filter(h=>h.faction==='Centauri Republic').length,Object.keys(expected).length);
 assert.equal(podPurchaseLimit,podLimit);
});

test('Decurion assault cruiser has four inherent Marines and four-pod combined limit, not four dedicated slots',()=>{const h=BUILTIN_SHIP_CATALOG.find(x=>x.id==='centauri-decurion-v2-2e-sf');assert.equal(h.marineComplement,4);assert.equal(listBuiltinShips().find(x=>x.id===h.id).marineComplement,4);assert.equal(h.hangar.breachingPods,2);assert.equal(h.hangar.assaultShuttles,24);const p=boardingPurchase(h,{dedicated:2,assault:2});assert.equal(p.count,4);assert.equal(p.points,160);assert.equal(p.marineTotal,12);assert.equal(p.reserve,8);assert.equal(boardingPurchase(h,{dedicated:2,shuttles:2}).points,180);assert.equal(boardingPurchase(h,{dedicated:2,assault:2,extraMarines:7}).marineTotal,19);assert.throws(()=>boardingPurchase(h,{dedicated:3}));assert.throws(()=>boardingPurchase(h,{dedicated:2,assault:3}));assert.throws(()=>boardingPurchase(h,{dedicated:2,assault:2},0,23));assert.throws(()=>boardingPurchase(h,{extraMarines:8}));});
