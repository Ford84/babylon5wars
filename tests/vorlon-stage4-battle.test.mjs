import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {validateFleet} from '../shared/fleet-setup.mjs';
import {createBattle,executeBattle,battleView,requiredActors} from '../shared/automated-battle.mjs';
import {runPassiveActions} from '../shared/battle-passive.mjs';
import {activeShuttles,activeFighterFlights,shuttleCombatUnit} from '../shared/vorchan-operations.mjs';
import {prepareModernFire} from '../shared/vorlon-combat-bridge.mjs';
import {validateFireDeclaration} from '../shared/fire-orders.mjs';
import {weaponReadiness} from '../shared/weapon-readiness.mjs';
import {effectiveCondition} from '../shared/ship-condition.mjs';
import {ballisticProfile} from '../shared/ballistic-battle.mjs';
import {defensiveOnly} from '../shared/interception-policy.mjs';
import {movementOptions} from '../shared/movement-options.mjs';
import {orientationEffects} from '../shared/advanced-movement.mjs';
import {capacitorCharge,createVorlonPower,beginVorlonPower,beforeVorlonMovement,reconcileCapacitors} from '../shared/vorlon-power.mjs';
import {modernProfiles,planVorlonFire,rollModernDamage} from '../shared/vorlon-modern-weapons.mjs';
import {validateElint,elintAttackEffects,disruptionQueue,selectDisruption,ewPositionSnapshot} from '../shared/elint.mjs';
import {VORCHAR_ID} from '../shared/vorchar.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {checkMountArc,vorchanTargetingPreview} from '../shared/weapon-targeting.mjs';
import {resolveVorchanShipFire,attackId,initialWeaponHistory} from '../shared/weapon-resolution.mjs';
import {initialiseAdvancedState} from '../shared/advanced-ship-state.mjs';
import {settleModernDefence} from '../shared/vorlon-combat-bridge.mjs';
import {validateDefensiveAssignment} from '../shared/fire-orders.mjs';
import {interceptModifiers} from '../shared/weapon-interception.mjs';
import {currentMover} from '../shared/vorchan-operations.mjs';
const id=n=>'vorlon-'+n+'-v1-2e-wa', enemyId='centauri-vorchan-v3-2e-sf';
const trial=x=>x.private_state.trial;
const units=s=>[...s.ships,...activeShuttles(s).map(shuttleCombatUnit),...activeFighterFlights(s)].map(x=>({...x,sameHexPrevious:s.approaches?.[x.id]??{}}));
const die=(n,ctx)=>n===20?(ctx?.label?.includes('Initiative')?(ctx.actorId==='p1'?2:19):ctx?.label?.includes('Primary')?8:ctx?.label?.includes('Location')?16:1):Math.min(n,6);
function start(entries){const members=[{user_id:'p1'},{user_id:'p2'}];const fleet=validateFleet(entries.map(([catalogId,ownerId,q,r,facing,speed])=>({catalogId,ownerId,q,r,facing,speed,fighterFlights:{}})),members,'standard','free');const rows=fleet.map((e,i)=>{const h=hullProfile(e.catalogId);return {id:'u'+i,label:h.name,owner_id:e.ownerId,q:e.q,r:e.r,facing:e.facing,speed:e.speed,private_state:{trial:{libraryId:h.id,shipDataRevision:h.dataRevision,fighterFlights:e.fighterFlights}}};});return createBattle(rows,members,'standard',{operations:true,combatFlow:'guided'});}
function defaultCommand(s,actor){const view=battleView(s,actor);let command;runPassiveActions({...s,passivePlayerId:actor},undefined,{requiredActors:x=>command?[]:requiredActors(x),attackShips:units,ccewEligible:x=>x.ships.filter(ship=>view.closeCombatOptions.some(o=>o.shipId===ship.id)),executeCommand:(x,who,action)=>{command=action;return {...x,journal:[]};}});assert.ok(command,s.phase);return command;}
function exec(s,actor,action){try{return executeBattle(JSON.parse(JSON.stringify(s)),actor,action,die);}catch(e){throw Error('turn '+s.turn+' '+s.phase+' '+actor+' '+JSON.stringify(action)+': '+e.message,{cause:e});}}
function enemyShot(s,ship,target){const h=hullProfile(trial(ship).libraryId);for(const m of h.weaponMounts){const w=h.weapons.find(x=>x.id===m.weaponId);if(ballisticProfile(w.id)||defensiveOnly(w))continue;for(const mode of w.modes.filter(x=>!['Defensive','Piercing','Sustained','Flash'].includes(x))){const shot={shipId:ship.id,targetId:target.id,mountId:m.id,gun:1,role:'offensive',mode,order:1};if(!weaponReadiness({mountId:m.id,turn:s.turn,trial:trial(ship),mode}).ready)continue;try{validateFireDeclaration({playerId:ship.owner_id,ships:units(s),fire:{shots:[shot]},turn:s.turn,ewSnapshot:s.ewSnapshot,elintDisruptions:s.elintDisruptions});return shot;}catch(e){if(!(e instanceof RangeError))throw e;}}}return null;}
const discharge=(mountId,targetId,order,level=1)=>({id:'shot-'+order,kind:'discharge',mountId,role:'offensive',targetId,order,powerLevel:level,mode:'Raking'});
function modernOrders(s,ship,target){const orders=[],h=hullProfile(trial(ship).libraryId);for(let i=0;i<4;i++)for(const m of h.weaponMounts.filter(m=>m.weaponId==='discharge-cannon')){const next=[...orders,discharge(m.id,target.id,orders.length+1,i===0?Math.min(3,m.mountNumber):1)];try{prepareModernFire({ship:units(s).find(x=>x.id===ship.id),ships:units(s),trial:trial(ship),turn:s.turn,orders:next,ewSnapshot:s.ewSnapshot,elintDisruptions:s.elintDisruptions});orders.push(next.at(-1));}catch(e){if(!(e instanceof RangeError))throw e;}}return orders;}
function drive(name,entries,{scout=false,agile=false}={}){let s=start(entries),steps=0,modern=0,conventional=0,disruptions=0,manoeuvres=[],events={},mounts=new Set(),receipt=[];const p1=()=>s.ships.find(x=>x.id==='u0');let movedTurn=0;while(s.status==='active'&&s.turn<=2&&steps++<1800){const actor=requiredActors(s)[0];assert.ok(actor,s.phase);let action=defaultCommand(s,actor);const ship=s.ships.find(x=>x.id===action.shipId)||s.ships.find(x=>x.owner_id===actor&&!s.unitPhaseLocks?.[x.id])||s.ships.find(x=>x.owner_id===actor),target=s.ships.find(x=>x.owner_id!==actor&&!x.withdrawn&&!effectiveCondition(trial(x),s.turn).shipDestroyed);const h=hullProfile(trial(ship).libraryId);
 if(action.type==='power'&&h.powerModel==='capacitor')action={...action,shutdown:false,...(agile&&ship.id==='u0'?{purchasedThrust:1}:{})};
 if(action.type==='ew'&&target&&!effectiveCondition(trial(ship),s.turn).ewLock){action={...action,defensive:0,offensive:{[target.id]:4}};if(scout&&ship.id==='u0')action={...action,offensive:{[target.id]:6,u1:1},elint:{defensive:{u1:2},disruption:{[target.id]:6}}};}
 if(action.type==='elint-disrupt'&&action.scoutId==='u0')disruptions+=Object.values(action.removed).reduce((a,b)=>a+b,0);
 if(agile&&actor==='p1'&&s.phase==='movement'&&['move','movement-done'].includes(action.type)&&movedTurn!==s.turn){const u=p1();const opts=movementOptions(u,s.turn,s.mapPreset);const choice=opts.flatMap(o=>o.choices).find(c=>c.action.type==='agile-pivot'&&c.action.steps===1&&c.action.direction===1);assert.ok(choice,JSON.stringify({opts:opts.map(o=>o.name),diagnostics:(()=>{const d=[];movementOptions(u,s.turn,s.mapPreset,d);return d.filter(x=>x.name.startsWith('Pivot'))})(),state:trial(u).movement.state,e:effectiveCondition(trial(u),s.turn)}));const before=trial(u).movement.state;const ledger=structuredClone(trial(u).vorlonPower);assert.equal(ledger.payments['movement-thrust'].cost,2);const n=exec(s,actor,{type:'move',action:choice.action});const after=trial(n.ships.find(x=>x.id==='u0')).movement.state;assert.equal(after.facing,(before.facing+1)%6);assert.equal(after.motionFacing,before.motionFacing);assert.equal(after.thrustSpent-before.thrustSpent,1);assert.deepEqual(trial(n.ships.find(x=>x.id==='u0')).vorlonPower,ledger);assert.equal(orientationEffects(after,s.turn).fireModifier,-3);manoeuvres.push({turn:s.turn,type:'agile-pivot',cost:1});s=n;const roll=movementOptions(p1(),s.turn,s.mapPreset).flatMap(o=>o.choices).find(c=>c.action.type==='agile-roll');assert.ok(roll);s=exec(s,actor,{type:'move',action:roll.action});assert.equal(orientationEffects(trial(p1()).movement.state,s.turn).fireModifier,-6);assert.deepEqual(trial(p1()).vorlonPower,ledger);manoeuvres.push({turn:s.turn,type:'agile-roll',cost:1});movedTurn=s.turn;continue;}
 if(action.type==='fire'&&target){if(h.powerModel==='capacitor'){const orders=modernOrders(s,ship,target);action={...action,fire:{shots:[],vorlonOrders:orders}};if(ship.id==='u0'){modern+=orders.length;orders.forEach(o=>mounts.add(o.mountId));const energy=capacitorCharge(trial(ship).vorlonPower);const plan=prepareModernFire({ship:units(s).find(x=>x.id===ship.id),ships:units(s),trial:trial(ship),turn:s.turn,orders,ewSnapshot:s.ewSnapshot,elintDisruptions:s.elintDisruptions});assert.equal(capacitorCharge(plan.trial.vorlonPower),energy-orders.reduce((a,o)=>a+5*o.powerLevel,0));receipt.push({turn:s.turn,energy,shots:orders.length,remaining:capacitorCharge(plan.trial.vorlonPower)});}}else{const shot=enemyShot(s,ship,target);if(shot){action={...action,fire:{shots:[shot]}};conventional++;}}}
 s=exec(s,actor,action);for(const e of s.journal??[])events[e.type]=(events[e.type]??0)+1;
 }
 assert.ok(s.turn>=3||s.status==='finished',name+' did not complete two turns');assert.ok(modern>0&&conventional>0,JSON.stringify({modern,conventional,events,receipt,disruptions,mounts:[...mounts]}));if(scout)assert.ok(disruptions>=2);if(agile)assert.ok(manoeuvres.length>=2);if(name==='escort')assert.equal(mounts.size,3);assert.ok(events.attack_rolled>0&&events.damage_resolved>0);assert.ok(Object.values(trial(p1()).condition.damage.tracks).some(x=>x.marked>0),'actual return fire damage required');
 console.log('STAGE4_BATTLE '+JSON.stringify({name,turn:s.turn,status:s.status,steps,modern,conventional,disruptions,manoeuvres,mounts:[...mounts],receipt,events,damage:Object.fromEntries(s.ships.map(x=>[x.id,Object.values(trial(x).condition.damage.tracks).reduce((a,b)=>a+b.marked,0)]))}));}


test('Heavy Destroyer: persisted guided archaic cannon fire and enemy return fire',()=>drive('heavy-destroyer',[[id('heavy-destroyer'),'p1',5,10,1,0],[enemyId,'p2',9,10,4,0]]));

// Real registered Strike Cruiser, not a custom or staged fixture.
test('Strike Cruiser: guided archaic gun strengths, Pulsar, capacitor ledger and enemy return fire',()=>{
 let s=start([[id('strike-cruiser'),'p1',5,10,1,0],['centauri-primus-v3-2e-sf','p2',9,10,4,0]]),steps=0,events={},receipt=[],strengths=new Set(),pulsar=new Set(),returned=0;
 const own=()=>s.ships.find(x=>x.id==='u0');
 while(s.status==='active'&&s.turn<=2&&steps++<1200){
  const actor=requiredActors(s)[0];assert.ok(actor,s.phase);let action=defaultCommand(s,actor);
  const ship=s.ships.find(x=>x.owner_id===actor),target=s.ships.find(x=>x.owner_id!==actor&&!x.withdrawn&&!effectiveCondition(trial(x),s.turn).shipDestroyed);
  if(action.type==='power'&&actor==='p1')action={...action,shutdown:false};
  if(action.type==='ew'&&target&&!effectiveCondition(trial(ship),s.turn).ewLock)action={...action,defensive:0,offensive:{[target.id]:4}};
  if(action.type==='fire'&&target){
   if(actor==='p1'){
    const m=['lightning_1','lightning_2','lightning_3','lightning_4'];
    const lightning=(n,ids)=>({id:'lightning-'+n,kind:'lightning',mountIds:ids,role:'offensive',mode:ids.length===1?'Standard':'Raking',targetId:target.id,order:n});
    const orders=s.turn===1?[lightning(1,m),lightning(2,m.slice(0,1))]:[lightning(1,m.slice(0,2)),lightning(2,m.slice(1,4))];
    orders.push({id:'pulsar',kind:'discharge',mountId:'discharge_5',powerLevel:s.turn,role:'offensive',mode:'Pulse',targetId:target.id,order:3});
    const energy=capacitorCharge(trial(ship).vorlonPower),prepared=prepareModernFire({ship:units(s).find(x=>x.id===ship.id),ships:units(s),trial:trial(ship),turn:s.turn,orders,ewSnapshot:s.ewSnapshot,elintDisruptions:s.elintDisruptions});
    const shots=prepared.fire.shots;assert.deepEqual(shots.map(x=>x.vorlon.power),s.turn===1?[18,1,4]:[3,9,8]);
    const debit=shots.reduce((a,x)=>a+x.vorlon.power,0);assert.equal(capacitorCharge(prepared.trial.vorlonPower),energy-debit);
    for(const shot of shots){if(shot.vorlon.kind==='lightning')strengths.add(shot.vorlon.mountIds.length);else pulsar.add(shot.vorlon.power);}
    receipt.push({turn:s.turn,energy,debit,remaining:capacitorCharge(prepared.trial.vorlonPower)});
    action={...action,fire:{shots:[],vorlonOrders:orders}};
   }else{const shot=enemyShot(s,ship,target);if(shot){action={...action,fire:{shots:[shot]}};returned++;}}
  }
  s=exec(s,actor,action);for(const e of s.journal??[])events[e.type]=(events[e.type]??0)+1;
 }
 assert.ok(s.turn>=3||s.status==='finished');assert.deepEqual([...strengths].sort(),[1,2,3,4]);assert.deepEqual([...pulsar].sort(),[4,8]);assert.ok(returned>0);assert.ok(events.damage_resolved>=2);assert.ok(Object.values(trial(own()).condition.damage.tracks).some(x=>x.marked>0));
 assert.deepEqual(receipt,[{turn:1,energy:40,debit:23,remaining:17},{turn:2,energy:27,debit:20,remaining:7}]);
 console.log('STRIKE_CRUISER_BATTLE '+JSON.stringify({turn:s.turn,status:s.status,steps,returned,strengths:[...strengths].sort(),pulsar:[...pulsar].sort(),receipt,events,damage:Object.fromEntries(s.ships.map(x=>[x.id,Object.values(trial(x).condition.damage.tracks).reduce((a,b)=>a+b.marked,0)]))}));
});
