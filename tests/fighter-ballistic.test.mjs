import test from 'node:test';import assert from 'node:assert/strict';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
import {PRIMUS} from '../shared/primus.mjs';
import {RAZARIK_FLIGHT_DATA as R} from '../shared/fighter-catalog.mjs';
import {fighterBallisticOptions,commitFighterBallistics,lightTorpedoGuidance} from '../shared/fighter-ballistic.mjs';
import {rollBallisticDamage} from '../shared/ballistic-weapons.mjs';
test('purchase records per-fighter ammo and CP separately from reserve',()=>{const p=fighterPurchase(PRIMUS,{[R.id]:1},{loadedPerFighter:3,reserve:8});assert.equal(p.points,210+(18+8)*8);assert.equal(p.ammunitionReserve,8);assert.equal(p.flights[0].fighters[0].ammunition[R.ammunitionWeapon.id],3);});
test('Razarik launches independent salvos, cannot exceed per-fighter rate, guidance excludes other fire',()=>{const p=fighterPurchase(PRIMUS,{[R.id]:1},{loadedPerFighter:4}),f={...p.flights[0],id:'f',owner_id:'a',kind:'fighter-flight',status:'deployed',q:0,r:0,facing:0,speed:0},t={id:'t',owner_id:'b',q:1,r:-1,facing:3},units=[f,t],options=fighterBallisticOptions(f,units,2);assert.equal(options[0].stored,12);const r=commitFighterBallistics(f,units,2,[{mountId:R.ammunitionWeapon.id,salvos:[{targetId:t.id,count:3}]}]);assert.equal(r.salvos.length,3);assert.ok(r.salvos.every(s=>s.count===1));assert.equal(r.flight.fighters[0].ammunition[R.ammunitionWeapon.id],2);assert.equal(r.flight.fighters[1].ammunition[R.ammunitionWeapon.id],3);assert.equal(lightTorpedoGuidance(f,t,2),4);assert.equal(lightTorpedoGuidance({...f,ballisticOtherFire:true},t,2),0);assert.equal(rollBallisticDamage({salvo:r.salvos[0],hitIndex:1,die:()=>6}).damage,12);assert.throws(()=>commitFighterBallistics(f,units,2,[{mountId:R.ammunitionWeapon.id,salvos:[{targetId:t.id,count:13}]}]));});

import {initialiseBattle} from '../shared/battle-initialisation.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {applyHangar,hangarOptions} from '../shared/vorchan-operations.mjs';
import {chooseBallisticDamage,incomingBallisticShips,resolveBallisticShipTier} from '../shared/ballistic-ship-tier.mjs';

test('purchased Razarik fires, lands, reloads from a finite reserve and relaunches',()=>{
 const row=(id,owner,q,r,facing,options={})=>({
  id,owner_id:owner,label:id,q,r,facing,speed:0,private_state:{trial:{
   ...newVorchanTrialState(id,owner,q,r,facing),libraryId:PRIMUS.id,shipDataRevision:PRIMUS.dataRevision,...options,
  }},
 });
 const s=initialiseBattle([
  row('carrier','a',4,8,0,{fighterFlights:{[R.id]:1},fighterAmmo:{loadedPerFighter:2,reserve:2}}),
  row('target','b',5,7,3),
 ],[{user_id:'a'},{user_id:'b'}],'standard',{operations:true});
 const [carrier,target]=s.ships,[flight]=s.fighterFlights;
 const p=R.ammunitionWeapon;
 const ammo=f=>f.fighters[0].ammunition[p.id];
 const orders=[{mountId:p.id,salvos:[{targetId:target.id,count:2}]}];
 s.turn=1;
 applyHangar(s,carrier,{launchFighters:[flight.id]});
 s.turn=2;
 const fired=commitFighterBallistics(flight,[flight,target],s.turn,orders);
 Object.assign(flight,fired.flight);
 assert.equal(ammo(flight),0);
 assert.equal(fired.salvos.length,2);
 s.ballisticSalvos=fired.salvos;
 s.defences=[{playerId:'a',defence:{assignments:[]}},{playerId:'b',defence:{assignments:[]}}];
 assert.equal(incomingBallisticShips(s,[carrier,target,flight],'b').length,2);
 const units=[carrier,target,flight],die=sides=>sides===20?1:sides;
 for(let i=0;i<12&&!resolveBallisticShipTier(s,units,die);i++){
  const prompt=s.ballisticPending;
  const choice={attackId:prompt.attackId,hitIndex:prompt.hitIndex,value:prompt.choices[0]};
  assert.equal(prompt.actorId,'b');
  assert.throws(()=>chooseBallisticDamage(s,'a',choice),/legal ballistic damage choice/);
  chooseBallisticDamage(s,'b',choice);
 }
 assert.ok(s.journal.some(x=>x.type==='ballistic_attacks_rolled'&&x.attacks.every(a=>a.hits===1)));
 assert.ok(s.journal.some(x=>x.type==='ballistic_damage_resolved'));
 applyHangar(s,carrier,{recoverFighters:[flight.id+':1']});
 const landed=s.fighterFlights.find(f=>f.status==='aboard');
 assert.equal(ammo(landed),0);
 assert.equal(hangarOptions(s,carrier).fighterSupport.ammo.length,0);
 s.turn=3;
 applyHangar(s,carrier,{reloadAmmo:[{id:landed.id+':1',count:2}]});
 assert.equal(ammo(landed),2);
 assert.equal(carrier.private_state.trial.ammunitionReserve,0);
 s.turn=4;
 applyHangar(s,carrier,{launchFighters:[landed.id]});
 assert.equal(landed.status,'deployed');
 const relaunched=commitFighterBallistics(landed,[landed,target],5,orders);
 assert.equal(relaunched.salvos.length,2);
 assert.equal(ammo(relaunched.flight),0);
});
