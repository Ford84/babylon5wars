import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {flakIntercept,flakFlash,useFlak,blastLoad,fireBlast,blastCriticalLoss,removeBlastAmmo,destroyBlast} from '../shared/freedom-refit-weapon-rules.mjs';
test('flak degradation and laser restrictions',()=>{
 for(const [count,rating,laser] of [[1,-3,-1],[2,-5,-2],[3,-6,-3]]){assert.equal(flakIntercept({count}),rating);assert.equal(flakIntercept({count,laser:true}),laser);}
 assert.equal(flakIntercept({count:2,friendly:true,laser:true}),0);
 assert.equal(flakIntercept({count:2,friendly:true,distance:6}),0);
 assert.equal(flakIntercept({count:2,friendly:true,distance:5}),-5);
 assert.equal(flakIntercept({count:2,friendly:true,friendlyInArc:false}),0);
});
test('flak flash and mutually exclusive firing',()=>{
 assert.deepEqual(flakFlash(12,3).map(x=>x.damage),[12,3,3]);
 assert.ok(flakFlash(12,3).every(x=>x.ignoreArmour));
 assert.throws(()=>useFlak(useFlak({},1,'defensive'),1,'offensive'));
});
test('blast ammunition and criticals',()=>{
 const ammo=blastLoad({basic:18,penetrating:1,cluster:1});
 assert.throws(()=>blastLoad({basic:17,penetrating:3}));
 const p=fireBlast({ammo},'penetrating');assert.equal(p.damagePerPulse,7);assert.equal(p.state.ammo.penetrating,0);
 const c=fireBlast({ammo},'cluster');assert.equal(c.groupingRange,4);assert.equal(c.volleyBonus,1);assert.equal(c.maximumPulses,5);
 assert.equal(blastCriticalLoss(ammo,21),3);
 assert.deepEqual(removeBlastAmmo(ammo,{basic:2,cluster:1},3),{basic:16,penetrating:1,cluster:0});
 assert.throws(()=>fireBlast(destroyBlast({ammo})));
});
test('all 34 mounts inherit section arcs',()=>{
 const d=JSON.parse(readFileSync(new URL('../ship-imports/civilian-freedom-station-2258/stage3-layout.json',import.meta.url)));
 const sections=d.sourceMechanics.find(m=>m.id==='base-section-arcs').printedData.sections;
 assert.equal(d.weaponMounts.length,34);
 for(const m of d.weaponMounts){assert.equal(m.arc.start,sections[m.section].arcStart);assert.equal(m.arc.end,sections[m.section].arcEnd);}
});
