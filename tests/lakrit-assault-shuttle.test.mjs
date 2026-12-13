import test from 'node:test';
import assert from 'node:assert/strict';
import {LAKRIT,LARISI,armedShuttleArcs,armedShuttleProfile,assaultShuttleProfileForHull,createArmedShuttles,flyerAttackPreview,resolveFlyerShot,isAssaultShuttle} from '../shared/combat-flyers.mjs';
import {carrierFlyers,combatFlyerCapacity,combatFlyerPurchase,applyShuttleVolleys,shuttleDamageState} from '../shared/flyer-shuttle.mjs';
import {checkMountArc} from '../shared/weapon-targeting.mjs';
import {prepareCombatFlyerSmallCraftAttack} from '../shared/flyer-fire.mjs';
import {rollFighterWeaponDamage} from '../shared/fighter-weapons.mjs';
import {normaliseFighterExchange} from '../shared/fighter-combat.mjs';
const a={id:'astur',label:'Astur',owner_id:'a',q:0,r:0,facing:0,motionFacing:0,speed:0};
const astur={id:'centauri-astur-v2-2e-wcr',faction:'Centauri Republic',source:{sha256:'fbf929010f8238753664185325a8496db7556d2a65165b0934537bdcbcdff9bc'},combatPoints:430,hangar:{assaultShuttles:24},assaultShuttleComplement:{id:LAKRIT.id,capacity:24,combatPointsEach:20,damageBoxesEach:8}};
const falenna={...astur,id:'centauri-falenna-v2-2e-wcr',source:{sha256:'5ec56bc39bf31b6bba72420df11f284e6a51fdc4977c70892c8a33309d06cc3c'},hangar:{assaultShuttles:6},assaultShuttleComplement:{...astur.assaultShuttleComplement,capacity:6}};
const flyer={...carrierFlyers(a,astur,1)[0],status:'deployed',movement:{turn:2,remaining:0,complete:true}};
const enemy={id:'e',owner_id:'b',kind:'shuttle',status:'deployed',q:2,r:-2,facing:3,speed:0,damage:0,stats:{boxes:9,armour:2,defence:{forward:9,aft:9,port:9,starboard:9}}};
const preview=range=>flyerAttackPreview(flyer,enemy,{gun:1,turn:2,range,baseDefence:9,arcVerified:true,arcAllows:true,lineOfSight:true});
test('Lakrit original card and source-specific complement, not Larisi',()=>{
 assert.equal(armedShuttleProfile(flyer),LAKRIT);assert.notEqual(LAKRIT,LARISI);assert.ok(isAssaultShuttle(flyer));
 assert.deepEqual([LAKRIT.cost,LAKRIT.thrust,LAKRIT.boxes,LAKRIT.armour,LAKRIT.offensiveBonus,LAKRIT.initiativeBonus,LAKRIT.rammingFactor],[20,6,8,1,1,9,9]);
 assert.equal(combatFlyerCapacity(astur),24);assert.equal(combatFlyerCapacity(falenna),6);
 assert.equal(combatFlyerPurchase(astur,24).craftCost,480);assert.equal(combatFlyerPurchase(falenna,6).craftCost,120);
 assert.equal(new Set(carrierFlyers(a,astur,24).map(c=>c.id)).size,24);
 assert.throws(()=>carrierFlyers(a,falenna,7));assert.throws(()=>combatFlyerCapacity({...astur,source:{sha256:'wrong'}}));
 assert.throws(()=>combatFlyerCapacity({...astur,assaultShuttleComplement:{...astur.assaultShuttleComplement,damageBoxesEach:9}}));
 assert.equal(assaultShuttleProfileForHull({...astur,id:'unknown'}),null);
 for(const [id,sha,capacity] of [['centauri-astur-v2-2e-wcr','fbf929010f8238753664185325a8496db7556d2a65165b0934537bdcbcdff9bc',24],['centauri-astur-v2-2e-wcr-1985','fbf929010f8238753664185325a8496db7556d2a65165b0934537bdcbcdff9bc',24],['centauri-astur-v2-2e-wcr-2005','fbf929010f8238753664185325a8496db7556d2a65165b0934537bdcbcdff9bc',24],['centauri-falenna-v2-2e-wcr','5ec56bc39bf31b6bba72420df11f284e6a51fdc4977c70892c8a33309d06cc3c',6],['centauri-falenna-v2-2e-wcr-1975','5ec56bc39bf31b6bba72420df11f284e6a51fdc4977c70892c8a33309d06cc3c',6]]){
  const h={...astur,id,faction:'Centauri Republic',source:{sha256:sha},hangar:{assaultShuttles:capacity},assaultShuttleComplement:{...astur.assaultShuttleComplement,capacity}};
  assert.equal(combatFlyerCapacity(h),capacity,id);
 }
});
test('Lakrit forward hex wedge rotates with facing and excludes flank',()=>{
 const arc=armedShuttleArcs(flyer)[1];
 assert.equal(checkMountArc({shooter:flyer,target:{q:1,r:-1},arc}).allowed,true);
 assert.equal(checkMountArc({shooter:flyer,target:{q:1,r:0},arc}).allowed,false);
 assert.equal(checkMountArc({shooter:{...flyer,facing:1},target:{q:1,r:0},arc}).allowed,true);
});
test('Plasma Blaster uses D3+2 minus one per hex, clamped to zero, not a D6',()=>{
 assert.equal(preview(2).rangePenalty,-4);assert.equal(preview(2).threshold,6);
 for(const [range,die,expected] of [[0,1,3],[0,3,5],[2,3,3],[4,3,1],[4,1,0],[5,3,0]]) {
  const p={...preview(range),threshold:20};
  const shot=resolveFlyerShot(flyer,p,1,die);
  assert.equal(shot.result.damage,expected);assert.equal(shot.result.class,'Plasma');
  assert.throws(()=>resolveFlyerShot(shot.craft,p,1,die),/spent/);
 }
 assert.throws(()=>resolveFlyerShot(flyer,preview(2),1,4),/damage dice/);
 assert.equal(rollFighterWeaponDamage(LAKRIT.weapon,()=>3,2),3);
});
test('armed shuttle attack requests D3 and applies half armour to ordinary craft',()=>{
 const dice=[];const roll=sides=>{dice.push(sides);return sides===3?3:1};
 const attack=prepareCombatFlyerSmallCraftAttack(flyer,enemy,{gun:1},2,roll);
 assert.deepEqual(dice,[20,3]);assert.equal(attack.weaponCategory,'plasma');assert.deepEqual(attack.volleys,[[3]]);
 const exchange=normaliseFighterExchange({flights:[],shuttles:[structuredClone(enemy)],attacks:[attack],attackIndex:0,volleyIndex:0,damageLog:[],turn:2});
 assert.equal(exchange.shuttles[0].damage,2);
 assert.equal(applyShuttleVolleys(enemy,shuttleDamageState(enemy),{damage:3,plasma:true}).state.shuttleDamage,2);
});


test('Orto source permits exactly twelve Lakrit assault shuttles',()=>{
 const h={...astur,id:'centauri-orto-v3-2e-wcr',source:{sha256:'aa187ca0131b53bf1d2f077d592eef61cc88b462f0856429d61714b6c032b62f'},hangar:{assaultShuttles:12},assaultShuttleComplement:{...astur.assaultShuttleComplement,capacity:12}};
 assert.equal(combatFlyerCapacity(h),12);assert.equal(combatFlyerPurchase(h,12).craftCost,240);assert.equal(carrierFlyers(a,h,12).length,12);
 assert.throws(()=>carrierFlyers(a,h,13));assert.throws(()=>combatFlyerCapacity({...h,source:{sha256:'wrong'}}));assert.throws(()=>combatFlyerCapacity({...h,assaultShuttleComplement:{...h.assaultShuttleComplement,capacity:6}}));
 assert.equal(assaultShuttleProfileForHull({...h,faction:'Narn Regime'}),null);
});
