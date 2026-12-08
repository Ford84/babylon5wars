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
const id='vorlon-battle-destroyer-v2-2e-sf',enemyId='centauri-vorchan-v3-2e-sf';
const units=s=>[...s.ships,...activeShuttles(s).map(shuttleCombatUnit),...activeFighterFlights(s)].map(x=>({...x,sameHexPrevious:s.approaches?.[x.id]??{}}));
const trial=x=>x.private_state.trial;
function defaultCommand(s,actor,view){let command;runPassiveActions({...s,passivePlayerId:actor},undefined,{requiredActors:x=>command?[]:requiredActors(x),attackShips:units,ccewEligible:x=>x.ships.filter(ship=>view.closeCombatOptions.some(o=>o.shipId===ship.id)),executeCommand:(x,who,action)=>{command=action;return {...x,journal:[]};}});assert.ok(command,s.phase);return command;}
function vorlonOrders(s,ship,target){
 const t=trial(ship),orders=[],available=units(s);
 const options=[{id:'medium',kind:'lightning',mountIds:['lightning_port','lightning_starboard'],role:'offensive',targetId:target.id,mode:'Raking'},...['lightning_port','lightning_starboard'].map(m=>({id:m,kind:'lightning',mountIds:[m],role:'offensive',targetId:target.id,mode:'Standard'})),...Array.from({length:4},(_,i)=>({id:'discharge-'+i,kind:'discharge',mountId:'discharge_forward',role:'offensive',targetId:target.id,powerLevel:1,mode:'Raking'}))];
 for(const option of options){const next=[...orders,{...option,order:orders.length+1}];try{prepareModernFire({ship:available.find(x=>x.id===ship.id),ships:available,trial:t,turn:s.turn,orders:next,ewSnapshot:s.ewSnapshot,elintDisruptions:s.elintDisruptions});orders.push(next.at(-1));}catch(e){if(!(e instanceof RangeError))throw e;}}
 return orders;
}
function enemyShot(s,ship,target){const h=hullProfile(trial(ship).libraryId);for(const m of h.weaponMounts){const w=h.weapons.find(x=>x.id===m.weaponId);if(ballisticProfile(w.id)||defensiveOnly(w))continue;for(const mode of w.modes.filter(x=>!['Defensive','Piercing','Sustained','Flash'].includes(x))){const shot={shipId:ship.id,targetId:target.id,mountId:m.id,gun:1,role:'offensive',mode,order:1};if(!weaponReadiness({mountId:m.id,turn:s.turn,trial:trial(ship),mode}).ready)continue;try{validateFireDeclaration({playerId:ship.owner_id,ships:units(s),fire:{shots:[shot]},turn:s.turn,ewSnapshot:s.ewSnapshot,elintDisruptions:s.elintDisruptions});return shot;}catch(e){if(!(e instanceof RangeError))throw e;}}}return null;}
test('registered Battle Destroyer completes a persisted battle with real return fire',()=>{
 const members=[{user_id:'p1'},{user_id:'p2'}],entries=validateFleet([{ownerId:'p1',catalogId:id,q:5,r:10,facing:1,speed:0,fighterFlights:{}},{ownerId:'p2',catalogId:enemyId,q:9,r:10,facing:4,speed:0,fighterFlights:{}}],members,'standard','free');
 const rows=entries.map((e,i)=>{const h=hullProfile(e.catalogId);return {id:i?'b':'v',label:h.name,owner_id:e.ownerId,q:e.q,r:e.r,facing:e.facing,speed:e.speed,private_state:{trial:{libraryId:h.id,shipDataRevision:h.dataRevision,fighterFlights:e.fighterFlights}}};});
 let s=createBattle(rows,members,'standard',{operations:true,combatFlow:'guided'}),steps=0,modern=0,conventional=0,receivedDamage=false;const events=new Set();
 const die=(n,context)=>n===20?(context?.label?.includes('Initiative')?(context.actorId==='p1'?2:19):context?.label?.includes('Primary')?8:context?.label?.includes('Location')?16:1):n;
 while(s.status==='active'&&steps++<1800){const actor=requiredActors(s)[0];assert.ok(actor,s.phase);const view=battleView(s,actor),ship=s.ships.find(x=>x.owner_id===actor),target=s.ships.find(x=>x.owner_id!==actor);assert.ok(view.ships.filter(x=>x.owner_id!==actor).every(x=>x.private_state===undefined));let action=defaultCommand(s,actor,view);
  if(action.type==='power'&&actor==='p1')action={...action,shutdown:false};
  if(action.type==='ew'){const c=effectiveCondition(trial(ship),s.turn);if(!c.ewLock)action={...action,defensive:0,offensive:{[target.id]:Math.min(c.sensorStrength,c.offensiveLimited?Math.floor(c.sensorStrength/2):4)},...(actor==='p1'&&s.turn===1?{adaptiveArmour:{plasma:1}}:{})};}
  if(action.type==='fire'){if(actor==='p1'){const orders=vorlonOrders(s,ship,target);action={...action,fire:{shots:[],vorlonOrders:orders}};modern+=orders.length;}else{const shot=enemyShot(s,ship,target);if(shot){action={...action,fire:{shots:[shot]}};conventional++;}}}
  try{s=executeBattle(JSON.parse(JSON.stringify(s)),actor,action,die);}catch(e){throw Error('turn '+s.turn+' '+s.phase+' '+actor+' '+JSON.stringify(action)+': '+e.message,{cause:e});}
  for(const e of s.journal)events.add(e.type);receivedDamage ||= Object.values(trial(s.ships.find(x=>x.id==='v')).condition.damage.tracks).some(x=>x.marked>0);
 }
 assert.equal(s.status,'finished','Battle did not finish: '+s.turn+' '+s.phase+' '+steps);assert.equal(s.winner,'p1');assert.ok(modern>0&&conventional>0,'Both sides must fire');assert.ok(receivedDamage,'Vorlon must receive physical return fire');assert.ok(events.has('battle_finished'));console.log('VORLON_REGISTERED_BATTLE '+JSON.stringify({turn:s.turn,steps,modern,conventional,receivedDamage,winner:s.winner}));
});
