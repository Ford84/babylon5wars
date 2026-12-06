import test from 'node:test';
import assert from 'node:assert/strict';
import {REFERENCE} from '../valuation/valuation-model-v08.mjs';
import {estimateHull,estimateRefit,estimateHistorical} from '../valuation/ship-valuation.mjs';
import {quoteShip,quoteChurio,verifiedBase} from '../valuation/valuation-quote.mjs';
import {priceEnhancements,priceFighters} from '../valuation/valuation-enhancements.mjs';
const primus=()=>structuredClone(verifiedBase('centauri-primus-v3-2e-sf').hull);
test('all 33 reconciled published prices preserved; fitted scores reproduce v0.7',()=>{
 for(const [id,cp,expected] of REFERENCE){
  const h=verifiedBase(id).hull;const published=quoteShip({mode:'official',hullId:id});
  assert.equal(published.totalCP,cp,id);
  assert.ok(Math.abs(estimateHull(h).subtotalCP-expected)<.011,id);
 }
});
test('published unique Emperor transport remains a calibrated reference, never a Churio custom refit',()=>{
 const id='centauri-emperors-transport-v2-2e-sf',h=verifiedBase(id).hull;
 assert.equal(h.uniqueVessel,true);assert.equal(quoteShip({mode:'official',hullId:id}).totalCP,550);
 assert.throws(()=>verifiedBase('centauri-primus-varla-prido'),/published base/);
});
test('unchanged refit returns published base; no mutation',()=>{
 const h=primus(),before=JSON.stringify(h),q=estimateRefit(h,structuredClone(h),830);
 assert.equal(q.totalCP,830);assert.equal(q.deltaCP,0);assert.equal(JSON.stringify(h),before);
});
test('new design ignores caller-supplied CP; unknown weapon blocks total',()=>{
 const h=primus();h.combatPoints=1;assert.ok(estimateHull(h).subtotalCP>800);
 h.weaponMounts[0].weaponId='unknown-prototype';h.scs.systems.find(s=>s.id===h.weaponMounts[0].id).weaponCardId='unknown-prototype';
 const q=estimateHull(h);assert.equal(q.totalCP,null);assert.ok(q.issues.some(i=>i.code==='unknown-weapon'));
});
test('reject missing stats and invalid or non-Centauri hardware',()=>{
 let h=primus();delete h.sensorStrength;assert.throws(()=>estimateHull(h),/sensor/);
 h=primus();h.faction='Minbari';assert.throws(()=>estimateHull(h),/Centauri/);
 h=primus();h.weaponMounts[0].damageBoxes++;assert.throws(()=>estimateHull(h),/mismatch/);
 h=primus();h.crewQuality='elite';assert.throws(()=>estimateHull(h),/hardware-only/);
 assert.throws(()=>verifiedBase('centauri-primus-varla-prido'),/published base/);
});
test('rules-based prices are noncompounding, rounded per enhancement',()=>{
 const h=primus();
 const q=priceEnhancements(h,830,[{rule:'elite_crew'},{rule:'expert_navigator'},{rule:'expert_security_officer',authoritarian:true}],{allowUnofficial:true});
 assert.deepEqual(q.items.map(i=>i.cp),[415,58,42]);assert.equal(q.subtotalCP,515);
 assert.equal(priceEnhancements(h,830,[{rule:'expert_helmsman'}]).subtotalCP,21);
 assert.equal(priceEnhancements(h,830,[{rule:'improved_reactor'}],{year:2260}).subtotalCP,30);
 assert.equal(priceEnhancements(h,830,[{rule:'jump_accelerator'}],{year:2260}).subtotalCP,83);
 h.extraPower=-1;assert.equal(priceEnhancements(h,830,[{rule:'improved_reactor'}]).subtotalCP,90);
});
test('rules reject duplicate, unavailable, and unofficial without opt-in',()=>{
 const h=primus();assert.throws(()=>priceEnhancements(h,830,[{rule:'elite_crew'},{rule:'ultra_elite_crew'}]),/stack/);
 assert.throws(()=>priceEnhancements(h,830,[{rule:'improved_reactor'}],{year:2229}),/unavailable/);
 assert.throws(()=>priceEnhancements(h,830,[{rule:'expert_security_officer',authoritarian:true}]),/opt-in/);
});
test('fighters priced per fighter; capacity enforced',()=>{
 const h=primus(),id='centauri-sentri-v3-2e-sf';assert.equal(priceFighters(h,[{id,count:12}]).subtotalCP,504);
 assert.throws(()=>priceFighters(h,[{id,count:13}]),/capacity/);
});
test('historical changes use their own model',()=>{
 const q=estimateHistorical(425,{'weapon:particle-projector':-2,'weapon:light-particle-beam':4});
 assert.ok(Math.abs(q.deltaCP-10.18)<.011);assert.equal(q.totalCP,435);
 assert.equal(estimateHistorical(425,{'weapon:unknown':2}).totalCP,null);
});
test('specialist refit changes are not silently priced',()=>{
 const h=primus(),d=structuredClone(h);d.extraPower+=8;d.initiativeBonus+=2;d.jumpDelay-=2;
 const q=estimateRefit(h,d,830);assert.equal(q.totalCP,null);
 for(const code of ['jump-capability','initiative-change','power-change'])assert.ok(q.issues.some(i=>i.code===code),code);
});
test('Churio partial quotes keep original enhancement basis and price fighters once',()=>{
 const {prido,mograth}=quoteChurio();
 assert.equal(prido.totalCP,null);assert.equal(mograth.totalCP,null);
 assert.equal(prido.enhancementCP,515);assert.equal(prido.fighterCP,546);
 assert.equal(mograth.enhancementCP,426);assert.equal(mograth.fighterCP,0);
 assert.ok(prido.subtotalCP>2000&&prido.subtotalCP<2060);
 assert.ok(mograth.subtotalCP>900&&mograth.subtotalCP<940);
});
