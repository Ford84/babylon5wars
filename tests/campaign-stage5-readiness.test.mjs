import test from 'node:test';
import assert from 'node:assert/strict';
import {readinessEffects,recoveryPower,surpriseThrust,cruiseThreshold,initialiseCampaignReadiness,advanceShipReadiness,inactiveCruiseWeapons,flightReady,surpriseAdvantage,surpriseInitiativeGroup,damageFloor} from '../shared/campaign-readiness.mjs';
import {captureCampaignCondition,restoreCampaignCondition,validateCarryover} from '../shared/campaign-condition.mjs';
const trial=ship=>ship.private_state.trial;
test('source recovery examples and initiative schedules',()=>{
 const turns=[1,2,3,4,5,6,7];
 assert.deepEqual(turns.map(t=>recoveryPower('surprised',t,47)),[0,0,12,24,35,47,47]);
 assert.deepEqual(turns.map(t=>surpriseThrust(12,'surprised',t)),[6,6,8,10,12,12,12]);
 assert.deepEqual(turns.map(t=>readinessEffects('cruise',t).initiative),[-6,-5,-4,-3,-2,-1,0]);
 assert.deepEqual(turns.map(t=>readinessEffects('surprised',t).initiative),[0,0,-4,-3,-2,-1,0]);
 assert.deepEqual(turns.map(t=>readinessEffects('surprised',t).automaticLoss),[true,true,false,false,false,false,false]);
 assert.equal(cruiseThreshold(20),20);
});
test('cruise mounts and flight activate independently, with concurrent pilot arrival',()=>{
 const ship={id:'s',owner_id:'p1',private_state:{trial:{weaponReadiness:{a:{1:{lastFiredTurn:-3,lastActivatedTurn:-3}},b:{1:{lastFiredTurn:-3,lastActivatedTurn:-3}}}}}};
 const b={turn:1,ships:[ship],journal:[],fighterFlights:[{id:'f',carrierId:'s'}]};
 const rolls=[5,20,20,3,7,7];const die=()=>rolls.shift();
 initialiseCampaignReadiness(b,ship,{readiness:'cruise'},die);
 assert.deepEqual(inactiveCruiseWeapons(trial(ship)),['b']);assert.equal(trial(ship).weaponReadiness.a[1].lastFiredTurn,-3);
 assert.equal(flightReady(trial(ship),'f',1),false);assert.equal(trial(ship).campaignReadiness.flights.f.pilotReadyTurn,4);
 const n=b.journal.length;advanceShipReadiness(b,ship,die);assert.equal(b.journal.length,n);
 b.turn=2;advanceShipReadiness(b,ship,die);assert.deepEqual(inactiveCruiseWeapons(trial(ship)),[]);
 assert.equal(trial(ship).weaponReadiness.b[1].lastActivatedTurn,2);
 assert.equal(flightReady(trial(ship),'f',3),false);assert.equal(flightReady(trial(ship),'f',4),true);assert.equal(rolls.length,0);
});
test('surprise advantage is limited to an ambusher attacking a surprised target in turns one and two',()=>{
 const a={private_state:{trial:{campaignReadiness:{mode:'ready',ambushAdvantage:true}}}};
 const b={private_state:{trial:{campaignReadiness:{mode:'surprised'}}}};
 assert.equal(surpriseInitiativeGroup(b,2),0);assert.equal(surpriseInitiativeGroup(b,3),1);
 assert.equal(surpriseAdvantage(a,b,1),true);assert.equal(surpriseAdvantage(a,b,3),false);
 assert.equal(surpriseAdvantage(b,a,1),false);assert.equal(surpriseAdvantage(a,a,1),false);
 assert.deepEqual([damageFloor(10,1,true),damageFloor(6,1,true),damageFloor(8,1,true),damageFloor(10,1,false)],[3,2,1,1]);
});
function portableFixture(){
 const ship={id:'old',owner_id:'p1',private_state:{trial:{libraryId:'hull',shipDataRevision:1,condition:{damage:{tracks:{hull:{marked:4}}},effects:{engineLoss:2,engineShort:{turn:6,mode:'off'}},lastCriticalTurn:5},ammunitionReserve:2,ammunitionReserves:{rack:3},marineReserve:1,ballisticLaunchers:{rack:{stored:3,turn:5}},jump:{readyTurn:8,powered:true}}}};
 const battle={status:'finished',turn:5,ships:[ship],fighterFlights:[{id:'f',carrierId:'old',owner_id:'p1',status:'aboard',flightType:'fighter',fighters:[{slot:1,damage:2,pilot:'wounded',ammo:1}]},{id:'lost',carrierId:'old',status:'destroyed'}],shuttles:[{id:'s',carrierId:'old',owner_id:'p1',status:'aboard',damage:1}]};
 const unit={catalogId:'hull',dataRevision:1};
 const next={id:'new',owner_id:'p1',q:1,r:2,facing:2,speed:0,private_state:{trial:{condition:{damage:{tracks:{hull:{marked:0}}},effects:{}},ammunitionReserve:20,jump:{readyTurn:1}}}};
 return {ship,battle,unit,next};
}
test('portable condition preserves damage, critical effects, finite inventory and surviving carrier craft',()=>{
 const {ship,battle,unit,next}=portableFixture(),p=captureCampaignCondition(battle,ship);
 const nextBattle={fighterFlights:[{id:'fresh',carrierId:'new'}],shuttles:[{id:'fresh-shuttle',carrierId:'new'}]};
 restoreCampaignCondition(nextBattle,next,p,unit);const t=trial(next);
 assert.equal(t.condition.damage.tracks.hull.marked,4);assert.equal(t.condition.effects.engineLoss,2);assert.equal(t.condition.effects.engineShort.turn,1);
 assert.equal(t.ammunitionReserve,2);assert.equal(t.ammunitionReserves.rack,3);assert.equal(t.marineReserve,1);assert.equal(t.ballisticLaunchers.rack.stored,3);
 assert.equal(t.jump.readyTurn,3);assert.equal(nextBattle.fighterFlights.length,1);assert.equal(nextBattle.shuttles.length,1);
 assert.deepEqual(nextBattle.fighterFlights[0].fighters,[{slot:1,damage:2,pilot:'wounded',ammo:1}]);
 assert.equal(nextBattle.fighterFlights[0].carrierId,'new');assert.equal(nextBattle.shuttles[0].damage,1);
 assert.equal(t.fighterComplement.length,1);assert.equal(trial(ship).condition.effects.engineShort.turn,6);
});
test('carryover rejects mismatched hull revisions, unknown tracks and unresolved deployed craft',()=>{
 const {ship,battle,unit,next}=portableFixture();const p=captureCampaignCondition(battle,ship);
 assert.throws(()=>validateCarryover(p,{...unit,dataRevision:2}),RangeError);
 p.condition.damage.tracks.other={marked:1};
 assert.throws(()=>restoreCampaignCondition({fighterFlights:[],shuttles:[]},next,p,unit),RangeError);
 battle.fighterFlights[0].status='deployed';assert.throws(()=>captureCampaignCondition(battle,ship),RangeError);
});
