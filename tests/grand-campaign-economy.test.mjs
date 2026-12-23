import test from 'node:test';
import assert from 'node:assert/strict';
import {createGrandCampaign,acceptGrandInvitation,applyTerritoryDecision} from '../shared/grand-campaign-state.mjs';
import {bodyEconomicProfile,validateGrandEconomy,resolveGrandUpkeep,ratifyGrandTrade,chargeGrandResource,grandEconomyView} from '../shared/grand-campaign-economy.mjs';
const fresh=()=>acceptGrandInvitation(createGrandCampaign({id:'test',ownerId:'owner',playerId:'player'}),'player');
const account=(s,id)=>s.economy.accounts.find(a=>a.empireId===id);
const deal=(id,key)=>({id,treatyKey:key,empires:['alpha','beta'],ratifiedTurn:0,endedTurn:null});
test('source profiles and separate owner projections',()=>{
 assert.equal(bodyEconomicProfile('oceanic').mineral,75);
 assert.equal(bodyEconomicProfile('irradiated').growth,20);
 assert.equal(bodyEconomicProfile('gas-giant').cap,0);
 const s=fresh();validateGrandEconomy(s);
 assert.equal(grandEconomyView(s,'alpha').account.empireId,'alpha');
 assert.equal(grandEconomyView(s,'missing'),null);
 assert.equal(s.economy.turn,0);
});
test('upkeep posts income, food, maintenance and finite ore exactly once',()=>{
 const s=fresh(),n=resolveGrandUpkeep(s,1);
 assert.equal(account(n,'alpha').balance.credits,2300);
 assert.equal(account(n,'beta').balance.credits,2000);
 assert.equal(account(n,'alpha').balance.food,54);
 assert.equal(account(n,'beta').balance.ore,115);
 assert.equal(account(n,'alpha').balance.maintenance,1000);
 assert.equal(n.economy.bodies[0].oreReserve,1180);
 assert.equal(resolveGrandUpkeep(n,1),n);
 assert.throws(()=>resolveGrandUpkeep(n,3));
 assert.equal(s.economy.turn,0);
});
test('distinct agreements stack additively from next turn and duplicates are rejected',()=>{
 let s=fresh();s=ratifyGrandTrade(s,deal('a','one'));
 assert.equal(ratifyGrandTrade(s,deal('a','one')),s);
 assert.throws(()=>ratifyGrandTrade(s,deal('duplicate','one')));
 s=ratifyGrandTrade(s,deal('b','two'));
 const n=resolveGrandUpkeep(s,1);
 assert.equal(account(n,'alpha').balance.credits,2560);
 assert.equal(account(n,'beta').balance.credits,2200);
});
test('fractional extraction carries and costs round up without overspending',()=>{
 let s=fresh();s.economy.bodies[1].oreRate=1;
 s=resolveGrandUpkeep(s,1);
 assert.equal(account(s,'beta').carry.ore,75);
 s=resolveGrandUpkeep(s,2);
 assert.equal(account(s,'beta').carry.ore,50);
 assert.equal(account(s,'beta').balance.ore,101);
 const expense={id:'job',empireId:'beta',resource:'ore',exact100:125,source:'fixture'};
 const n=chargeGrandResource(s,expense);
 assert.equal(account(n,'beta').balance.ore,99);
 assert.equal(account(n,'beta').carry.ore,50);
 assert.equal(chargeGrandResource(n,expense),n);
 assert.throws(()=>chargeGrandResource(n,{...expense,exact100:126}));
 assert.throws(()=>chargeGrandResource(n,{...expense,id:'too-much',exact100:999999}));
});
test('depletion, shortage and ownership changes retain historical records',()=>{
 let s=fresh();s.economy.bodies[0].oreReserve=2;
 account(s,'alpha').balance.food=0;s.economy.bodies[0].farmRoll=1;
 s=applyTerritoryDecision(s,{id:'r1',systemId:'frontier',toEmpireId:'alpha',reason:'Ruling'});
 const n=resolveGrandUpkeep(s,1);
 assert.equal(n.economy.bodies[0].oreReserve,0);
 assert.equal(n.economy.ledger.filter(l=>l.empireId==='alpha'&&l.resource==='ore')[0].amount,2);
 assert.equal(grandEconomyView(n,'beta').ledger.every(l=>l.empireId==='beta'),true);
 assert.equal(n.transfers.length,1);
 const dry=fresh();account(dry,'alpha').balance.food=0;
 dry.economy.bodies[0].farmRoll=1;
 // Population farming cannot be below consumption; test explicit food expense instead.
 assert.throws(()=>chargeGrandResource(dry,{id:'food',empireId:'alpha',resource:'food',exact100:1,source:'test'}));
});
test('invalid populations and malformed economy fail validation',()=>{
 const s=fresh();s.economy.bodies[0].population=61;
 assert.throws(()=>validateGrandEconomy(s));
 const t=fresh();t.economy.accounts[0].carry.ore=100;
 assert.throws(()=>validateGrandEconomy(t));
});
test('tier presets and deposit quantities follow the source tables',async()=>{
 const {grandEconomicTier,mineralDepositQuantity}=await import('../shared/grand-campaign-economy.mjs');
 assert.equal(grandEconomicTier('major').credits,22500);
 assert.equal(grandEconomicTier('minor').facilitySize,'medium');
 assert.equal(mineralDepositQuantity('poor',10,2),600);
 assert.equal(mineralDepositQuantity('rich',10,6),1600);
 assert.throws(()=>mineralDepositQuantity('poor',10,4));
 assert.throws(()=>grandEconomicTier('unknown'));
});
test('pending invitations prevent strategic upkeep',()=>{
 const s=createGrandCampaign({id:'pending',ownerId:'owner',playerId:'player'});
 assert.throws(()=>resolveGrandUpkeep(s,1),/Invitation pending/);
});
test('food shortages are recorded without inventing population losses',()=>{
 let s=fresh();s.systems[0].bodies[0].kind='irradiated';
 s.economy.bodies[0].economicRoll=2;s.economy.bodies[0].farmRoll=0;
 account(s,'alpha').balance.food=0;
 const n=resolveGrandUpkeep(s,1);
 assert.deepEqual(n.economy.upkeeps[0].foodShortages,[{empireId:'alpha',missing:10}]);
 assert.equal(n.economy.bodies[0].population,10);
 assert.equal(account(n,'alpha').carry.ore,0);
});
