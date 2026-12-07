import test from 'node:test';import assert from 'node:assert/strict';
import {WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {independentGunCount,arrayBarrelCritical,loseArrayBarrel} from '../shared/independent-guns.mjs';
import {conventionalInterception} from '../shared/interception-policy.mjs';
import {rateReadiness} from '../shared/weapon-rate-of-fire.mjs';
test('Earth QPA is four independent standard particle beams, one shared turret, no overheating',()=>{
 const q=WEAPON_CATALOG['quad-particle-array'];
 assert.deepEqual([q.powerRequired,q.firingOptions[0].shots,q.damage,q.intercept,q.fireControl],[4,4,'1d10+6',-2,[4,4,4]]);
 assert.equal(independentGunCount(q),4);assert.equal(q.behaviour.overheat,undefined);
 for(let i=1;i<=4;i++)assert.equal(rateReadiness({weapon:q,history:{lastFiredTurn:1,lastActivatedTurn:1},turn:2}).ready,true);
 assert.equal(arrayBarrelCritical(q,19),false);assert.equal(arrayBarrelCritical(q,20),true);
 let lost=[];for(let i=1;i<=4;i++){const r=loseArrayBarrel(q,lost);lost=r.destroyedGuns;assert.equal(r.mountDestroyed,i===4);}assert.equal(new Set(lost).size,4);
 assert.equal(conventionalInterception([1,2,3,4].map(i=>({gunId:'q'+i,base:-2}))).total,-3);
});

import {weaponForMode} from '../shared/weapon-mode-profile.mjs';
import {weaponTypeForRecord} from '../shared/weapon-types.mjs';
import {prepareAdvancedWeapon} from '../shared/advanced-weapon-profiles.mjs';
import {advancedFireReadiness,buildPulseDamage,commitAdvancedFire} from '../shared/advanced-fire-resolution.mjs';
import {shipDamageDice} from '../shared/ship-damage-dice.mjs';
import {weaponChargeOverview,variableRate} from '../shared/weapon-rate-of-fire.mjs';
import {initialSustainedState,beginSustainedTurn,sustainedConfig,resolveSustainedShot} from '../shared/sustained-fire.mjs';
test('both LPAs retain one mount, mode-specific printed cards and next-shot intervals',()=>{
 for(const [id,power,l,p,ld,step,fc,intercept] of [['laser-pulse-array',5,3,2,3,1,[4,3,1],-2],['heavy-laser-pulse-array',6,4,3,4,2,[4,3,-1],-1]]){
  const card=WEAPON_CATALOG[id],laser=weaponForMode(card,'Raking'),pulse=weaponForMode(card,'Pulse');
  assert.equal(independentGunCount(card),1);assert.equal(variableRate(card),false);assert.equal(laser.id,pulse.id);assert.equal(laser.powerRequired,power);assert.equal(pulse.powerRequired,power);assert.equal(laser.armingTurns,l);assert.equal(pulse.armingTurns,p);assert.equal(laser.firingOptions[0].damageDice.count,ld);assert.equal(pulse.rangeHexesPerStep,step);assert.deepEqual(pulse.fireControl,fc);assert.equal(pulse.intercept,intercept);assert.equal(laser.intercept,null);
  assert.equal(weaponTypeForRecord(card,'Raking').interceptable,false);assert.equal(weaponTypeForRecord(card,'Pulse').interceptable,true);
  const history={lastFiredTurn:1,lastActivatedTurn:1};const ready=(mode,turn)=>rateReadiness({weapon:card,history,turn,order:{mode}}).ready;
  assert.equal(ready('Pulse',p),false);assert.equal(ready('Pulse',p+1),true);assert.equal(ready('Raking',p+1),false);assert.equal(ready('Raking',l+1),true);
  const rows=weaponChargeOverview(card,history,p+1).rows;assert.deepEqual(rows.map(r=>[r.mode,r.ready]),[['Raking',false],['Pulse',true]]);
  assert.throws(()=>weaponForMode(card,'Piercing'));assert.throws(()=>rateReadiness({weapon:card,history,turn:3,order:{mode:'Raking',rateOfFireTurns:p}}));
  assert.equal(shipDamageDice(card,{mode:'Raking'},()=>5).damageDice.length,ld);assert.equal(shipDamageDice(card,{mode:'Pulse'},()=>3).volleyRoll,3);
  assert.equal(prepareAdvancedWeapon(card).pulse.armingTurns,p);assert.equal(buildPulseDamage({weapon:card,rateOfFireTurns:p,targetNumber:10,attackRoll:10,volleyRoll:3}).pulseCount,3);
 }
});
test('heavy LPA cannot fire pulse while sustained attack active or during mandatory cooldown',()=>{
 const weapon=WEAPON_CATALOG['heavy-laser-pulse-array'],cfg=prepareAdvancedWeapon(weapon).sustained,conditions={targetId:'target',inArc:true,lineOfSight:true,movementQualified:true};
 let s=initialSustainedState();for(let turn=1;turn<=4;turn++){s=beginSustainedTurn(cfg,s,{turn,power:12});if(turn<4)s={...s,completed:true};}
 let t={advancedSystems:{sustained:{w:s}},weaponReadiness:{w:{1:{lastFiredTurn:0,lastActivatedTurn:1}}}};
 assert.equal(advancedFireReadiness({weapon,trial:t,mountId:'w',turn:4,order:{mode:'Sustained'},conditions}).ready,true);
 commitAdvancedFire(t,{weapon,mountId:'w',mode:'Sustained',targetId:'target',conditions,hit:true});s=beginSustainedTurn(cfg,t.advancedSystems.sustained.w,{turn:5,power:12});t.advancedSystems.sustained.w=s;
 assert.equal(advancedFireReadiness({weapon,trial:t,mountId:'w',turn:5,order:{mode:'Pulse'}}).ready,false);commitAdvancedFire(t,{weapon,mountId:'w',mode:'Sustained',targetId:'target',conditions,hit:true});assert.equal(t.advancedSystems.sustained.w.cooldownTurn,6);
 t.advancedSystems.sustained.w=beginSustainedTurn(cfg,t.advancedSystems.sustained.w,{turn:6,power:0,online:false});assert.equal(advancedFireReadiness({weapon,trial:t,mountId:'w',turn:6,order:{mode:'Pulse'}}).ready,false);
});
