import test from 'node:test';
import assert from 'node:assert/strict';
import {newFighterFlight,fighterFlightStatus} from '../shared/centauri-combat-data.mjs';
import {planFighterLaunches,launchFighterGroup,fighterRendezvousOptions,validateFighterRendezvous,applyFighterRendezvous,collectLaunchedFighters,movementRendezvousOptions,rejoinDuringMovement} from '../shared/partial-fighter-launch.mjs';
import {initialiseBattle} from '../shared/battle-initialisation.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {applyHangar,hangarOptions} from '../shared/carrier-operations.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
const NIAL='minbari-nial-v3-2e-sf',LESHATH='minbari-leshath-v2-2e-sf',MORSHIN='minbari-morshin-v2-2e-sf';
const row=(id,owner,libraryId,flights=0)=>({id,owner_id:owner,label:id,q:4,r:4,facing:0,speed:0,private_state:{trial:{...newVorchanTrialState(id,owner,4,4,0),libraryId,shipDataRevision:hullProfile(libraryId).dataRevision,fighterFlights:flights?{[NIAL]:flights}:{},combatFlyers:0}}});
const setup=(id,count)=>initialiseBattle([row('carrier','p1',id,count),row('enemy','p2','centauri-vorchan-v3-2e-sf')],[{user_id:'p1'},{user_id:'p2'}],'standard',{operations:true});
const active=s=>s.fighterFlights.filter(f=>f.status==='deployed');
const total=s=>s.fighterFlights.reduce((n,f)=>n+f.fighters.length,0);
test('Leshath launches three individual fighters, then the remaining three and rejoins at carrier',()=>{
 let s=setup(LESHATH,1),ship=s.ships[0],o=hangarOptions(s,ship),id=o.fighterAboard[0].id;assert.equal(o.rate,3);
 const slots=[1,2,3].map(n=>id+':'+n);s.fighterFlights[0].fighters[0].damage=2;
 assert.throws(()=>applyHangar(s,ship,{launchFighters:[id]}),/rate exceeded/i);
 assert.throws(()=>applyHangar(s,ship,{launchFighterSlots:[...slots,id+':4']}),/rate exceeded/i);
 assert.throws(()=>applyHangar(s,ship,{launchFighterSlots:[slots[0],slots[0]]}),/selection/i);
 applyHangar(s,ship,{launchFighterSlots:slots});assert.equal(active(s).length,1);assert.equal(fighterFlightStatus(active(s)[0]).activeCount,3);assert.equal(active(s)[0].fighters[0].damage,2);assert.equal(total(s),6);
 s=JSON.parse(JSON.stringify(s));s.turn=2;ship=s.ships[0];o=hangarOptions(s,ship);assert.deepEqual(o.fighterAboard[0].activeSlots,[4,5,6]);
 active(s)[0].weaponHistory={primary:2};applyHangar(s,ship,{launchFighters:[id],collectOnLaunch:true});assert.equal(active(s).length,1);assert.equal(fighterFlightStatus(active(s)[0]).activeCount,6);assert.equal(active(s)[0].weaponHistory.primary,2);assert.equal(active(s)[0].fighters[0].damage,2);assert.equal(total(s),6);
});
test('Morshin may launch twelve craft per turn without changing total complement',()=>{
 const s=setup(MORSHIN,8),ship=s.ships[0],o=hangarOptions(s,ship);assert.equal(o.rate,12);assert.equal(o.fighterAboard.length,8);
 applyHangar(s,ship,{launchFighters:o.fighterAboard.slice(0,2).map(f=>f.id)});assert.equal(active(s).length,2);assert.equal(total(s),48);assert.equal(hangarOptions(s,ship).fighterAboard.length,6);
});
test('partial fragments may only rejoin their own missing elements at matching geometry',()=>{
 const s=setup(LESHATH,1),ship=s.ships[0],id=hangarOptions(s,ship).fighterAboard[0].id;
 applyHangar(s,ship,{launchFighterSlots:[id+':1',id+':2',id+':3']});s.turn=2;applyHangar(s,ship,{launchFighters:[id]});const [a,b]=active(s);
 b.speed=1;assert.equal(fighterRendezvousOptions(s,ship).length,0);b.speed=0;b.q++;assert.equal(fighterRendezvousOptions(s,ship).length,0);b.q=a.q;
 const o=hangarOptions(s,ship);assert.equal(o.rejoinFlights.length,1);assert.throws(()=>applyHangar(s,ship,{rejoinFlights:['invalid']}));applyHangar(s,ship,{rejoinFlights:[o.rejoinFlights[0].id]});assert.equal(active(s).length,1);assert.equal(total(s),6);
});

test('rendezvous at end of movement keeps the current mover, spent thrust, and completed target lock',()=>{
 const s=setup(LESHATH,1),ship=s.ships[0],id=hangarOptions(s,ship).fighterAboard[0].id;
 applyHangar(s,ship,{launchFighterSlots:[id+':1',id+':2',id+':3']});s.turn=2;applyHangar(s,ship,{launchFighters:[id]});
 const [a,b]=active(s);s.phase='movement';a.movement={remaining:0,spent:5};b.movement={remaining:0,spent:3};s.unitLocks={};
 assert.equal(movementRendezvousOptions(s,a).length,0);s.unitLocks[b.id]=true;
 assert.equal(movementRendezvousOptions(s,a)[0].id,b.id);b.movement.remaining=1;assert.throws(()=>rejoinDuringMovement(s,a,b.id,()=>{}));b.movement.remaining=0;
 rejoinDuringMovement(s,a,b.id,()=>{});assert.equal(active(s).length,1);assert.equal(active(s)[0].id,a.id);assert.equal(a.movement.spent,5);assert.equal(b.status,'disbanded');assert.equal(s.unitLocks[b.id],true);assert.equal(total(s),6);
});

test('partial launch from an independent Centauri bay retains recovery provenance and exact occupancy',()=>{
 const SENTRI='centauri-sentri-v3-2e-sf',AMAR='centauri-amar-v2-2e-sf';
 const carrier=row('carrier','p1',AMAR);carrier.private_state.trial.fighterFlights={[SENTRI]:1};
 const s=initialiseBattle([carrier,row('enemy','p2','centauri-vorchan-v3-2e-sf')],[{user_id:'p1'},{user_id:'p2'}],'standard',{operations:true});
 const ship=s.ships[0],before=hangarOptions(s,ship),id=before.fighterAboard[0].id,bay=before.occupantBays[id+':1'];
 const rate=before.bays.find(b=>b.systemId===bay).rate;assert.ok(rate>=3);
 applyHangar(s,ship,{launchFighterSlots:[id+':1',id+':2',id+':3']});
 assert.equal(active(s)[0].hangarBayId,bay);assert.equal(hangarOptions(s,ship).bays.find(b=>b.systemId===bay).occupied,before.bays.find(b=>b.systemId===bay).occupied-3);
 s.turn=2;const recovered=hangarOptions(s,ship).fighterSupport.recover.map(c=>c.id);
 assert.equal(recovered.length,3);applyHangar(s,ship,{recoverFighters:recovered,recoveryBays:Object.fromEntries(recovered.map(id=>[id,bay]))});
 assert.equal(hangarOptions(s,ship).bays.find(b=>b.systemId===bay).occupied,before.bays.find(b=>b.systemId===bay).occupied);
});

test('Morshin full complement launches and lands all 48 Nials and two Flyers over five turns each',()=>{
 let s=setup(MORSHIN,8);const ship=s.ships[0]; // Add the printed optional Flyers through the normal battle initializer.
 const carrier=row('carrier','p1',MORSHIN,8);carrier.private_state.trial.combatFlyers=2;
 s=initialiseBattle([carrier,row('enemy','p2','centauri-vorchan-v3-2e-sf')],[{user_id:'p1'},{user_id:'p2'}],'standard',{operations:true});
 for(let turn=1;turn<=5;turn++){s.turn=turn;const ship=s.ships[0],o=hangarOptions(s,ship);const ids=o.fighterAboard.slice(0,2).map(f=>f.id);applyHangar(s,ship,{launchFighters:ids,launch:turn===5?o.aboard:[]});assert.equal(total(s),48);}
 assert.equal(active(s).length,8);assert.equal(s.shuttles.filter(x=>x.carrierId==='carrier'&&x.status==='deployed').length,2);
 for(let turn=6;turn<=10;turn++){s.turn=turn;const ship=s.ships[0],o=hangarOptions(s,ship);const fighters=o.fighterSupport.recover.slice(0,12).map(x=>x.id);applyHangar(s,ship,{recoverFighters:fighters,recover:turn===10?o.recover:[]});assert.equal(total(s),48);s=JSON.parse(JSON.stringify(s));}
 const o=hangarOptions(s,s.ships[0]);assert.equal(o.fighterAboard.reduce((n,f)=>n+f.count,0),48);assert.equal(o.aboard.length,2);assert.equal(active(s).length,0);assert.equal(o.lossRequired,0);
});
