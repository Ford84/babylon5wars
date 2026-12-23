import test from 'node:test';
import assert from 'node:assert/strict';
import {createGrandCampaign,acceptGrandInvitation,applyTerritoryDecision,grandCampaignView,validateGrandCampaign} from '../shared/grand-campaign-state.mjs';
import {resolveGrandUpkeep} from '../shared/grand-campaign-economy.mjs';
import {grandHexDistance,grandHexContents,grandBodyKind,grandInitialGateCount,grandSystemBodyCount,generateGrandBeaconLanes,
 grandLocalDistance,grandNormalSpaceSpeed,grandCoherentSpeed,changeGrandGateAccess,orderGrandGateWorks,
 quoteGrandBeaconRoute,recordGrandGateTransit,advanceGrandGeography,linkGrandBeacons,validateGrandGeography} from '../shared/grand-campaign-geography.mjs';
const fresh=()=>acceptGrandInvitation(createGrandCampaign({id:'campaign',ownerId:'owner',playerId:'player'}),'player');
const access=(id,gateId,mode,beaconOnline=true,permits=[])=>({id,gateId,access:{mode,beaconOnline,permits}});
const tick=(s,t)=>advanceGrandGeography(resolveGrandUpkeep(s,t),t);
function rich(){
 const s=fresh();
 for(const a of s.economy.accounts)Object.assign(a.balance,{credits:50000,ore:50000,haOre:100,maintenance:5000});
 // Upkeep adds income, so balances remain sufficient for multi-turn tests.
 return s;
}
test('source rolls and axial geometry have explicit boundaries',()=>{
 assert.equal(grandHexDistance({q:0,r:0},{q:2,r:-3}),3);
 assert.throws(()=>grandHexDistance({q:0.5,r:0},{q:0,r:0}));
 assert.deepEqual([1,3,4,9,10].map(grandHexContents),['system','system','empty','empty','unknown']);
 assert.equal(grandBodyKind(3,6),'terrestrial');assert.equal(grandBodyKind(8,7),'irradiated');
 assert.equal(grandBodyKind(10,7),'gas-giant');assert.equal(grandSystemBodyCount(10),11);
 assert.equal(grandInitialGateCount(4,null,0),0);assert.equal(grandInitialGateCount(8,2,2),2);
 assert.throws(()=>grandInitialGateCount(10,null,1));
 assert.equal(grandNormalSpaceSpeed(5),3);assert.equal(grandCoherentSpeed([7,4,6]),4);
 const s=fresh();s.systems[0].bodies.push({id:'extra',name:'Extra',kind:'barren'});
 assert.equal(grandLocalDistance(s,'west','west-1','extra'),1);
 assert.throws(()=>grandLocalDistance(s,'west','west-1','east-1'));
});
test('initial links prefer closest eligible systems and reject impossible layouts',()=>{
 const systems=[{id:'a',q:0,r:0},{id:'b',q:1,r:0},{id:'c',q:7,r:0}];
 const gates=systems.map(s=>({id:s.id+'-g',systemId:s.id}));
 const lanes=generateGrandBeaconLanes(systems,gates,{'a-g':2,'b-g':1,'c-g':1});
 assert.deepEqual(lanes.map(l=>[l.a,l.b]),[['a-g','b-g'],['a-g','c-g']]);
 assert.throws(()=>generateGrandBeaconLanes(systems.slice(0,1),gates.slice(0,1),{'a-g':1}));
});
test('entry restrictions permit exit and transit fees transfer once',()=>{
 let s=rich();
 s=changeGrandGateAccess(s,'alpha',access('restrict','west-gate','restricted',true,[{empireId:'beta',fee:7}]));
 assert.equal(quoteGrandBeaconRoute(s,'beta','west','east').feePerShip,7);
 const before=structuredClone(s),cmd={id:'pass',from:'west',to:'east',ships:3};
 s=recordGrandGateTransit(s,'beta',cmd);
 assert.equal(s.economy.accounts[0].balance.credits,before.economy.accounts[0].balance.credits+21);
 assert.equal(s.economy.accounts[1].balance.credits,before.economy.accounts[1].balance.credits-21);
 assert.equal(recordGrandGateTransit(s,'beta',cmd),s);
 assert.throws(()=>recordGrandGateTransit(s,'beta',{...cmd,ships:4}),/reused/);
 s=changeGrandGateAccess(s,'alpha',access('lock','west-gate','locked'));
 assert.equal(quoteGrandBeaconRoute(s,'beta','west','east'),null);
 assert.ok(quoteGrandBeaconRoute(s,'beta','east','west'));
 s=changeGrandGateAccess(s,'alpha',access('off','west-gate','locked',false));
 assert.equal(quoteGrandBeaconRoute(s,'beta','east','west'),null);
 assert.throws(()=>changeGrandGateAccess(s,'beta',access('bad','west-gate','open')));
 assert.equal(grandCampaignView(s,'player').geography.gates.find(g=>g.id==='west-gate').access,undefined);
});
test('gate works reserve costs, finish on time and retain lane capacity',()=>{
 let s=rich(),before=structuredClone(s);
 const upgrade={id:'upgrade',action:'upgrade',gateId:'west-gate'};
 s=orderGrandGateWorks(s,'alpha',upgrade);
 assert.equal(s.economy.accounts[0].balance.ore,before.economy.accounts[0].balance.ore-1500);
 assert.equal(orderGrandGateWorks(s,'alpha',upgrade),s);
 assert.equal(quoteGrandBeaconRoute(s,'alpha','west','east'),null);
 s=tick(s,1);assert.equal(s.geography.gates[0].status,'upgrading');
 s=tick(s,2);assert.equal(s.geography.gates[0].capacity,6);
 assert.ok(quoteGrandBeaconRoute(s,'alpha','west','east'));
 const build={id:'build',action:'build',gateId:'new-gate',systemId:'west',bodyId:'west-1'};
 s=orderGrandGateWorks(s,'alpha',build);
 for(let t=3;t<=6;t++)s=tick(s,t);
 assert.equal(s.geography.gates.find(g=>g.id==='new-gate').status,'active');
 assert.throws(()=>linkGrandBeacons(s,{id:'duplicate',a:'new-gate',b:'east-gate'}),/Duplicate/);
 assert.throws(()=>orderGrandGateWorks(s,'beta',{...build,id:'bad',gateId:'bad-gate'}));
 validateGrandCampaign(JSON.parse(JSON.stringify(s)));
});
test('shortage, ownership change and replay cannot bypass gate availability',()=>{
 let s=rich();
 s=applyTerritoryDecision(s,{id:'transfer',systemId:'west',toEmpireId:'beta',reason:'Scenario ruling'});
 assert.equal(s.geography.gates[0].access.mode,'locked');
 assert.equal(quoteGrandBeaconRoute(s,'alpha','west','east'),null);
 s=resolveGrandUpkeep(s,1);s.economy.accounts[1].balance.maintenance=0;
 s=advanceGrandGeography(s,1);
 assert.equal(quoteGrandBeaconRoute(s,'beta','west','east'),null);
 assert.equal(advanceGrandGeography(s,1),s);
 assert.throws(()=>advanceGrandGeography(s,3));
});
test('invalid topology and unaffordable works leave the original intact',()=>{
 const s=fresh();
 const broken=structuredClone(s);broken.geography.lanes.push({...broken.geography.lanes[0],id:'other'});
 assert.throws(()=>validateGrandGeography(broken),/Duplicate/);
 const off=structuredClone(s);off.geography.systems[1].q=0;off.geography.systems[1].r=0;
 assert.throws(()=>validateGrandGeography(off),/Duplicate/);
 assert.throws(()=>orderGrandGateWorks(s,'alpha',{id:'build',action:'build',gateId:'new',systemId:'west',bodyId:'west-1'}),/Insufficient/);
 assert.equal(s.geography.gates.length,2);
});
test('seeded galaxies reproduce body contents and hide unknown hex contents',async()=>{
 const {generateGrandGalaxy}=await import('../shared/grand-campaign-geography.mjs');
 const a=generateGrandGalaxy({width:20,height:20,seed:12345});
 assert.deepEqual(a,generateGrandGalaxy({width:20,height:20,seed:12345}));
 assert.notDeepEqual(a,generateGrandGalaxy({width:20,height:20,seed:54321}));
 assert.ok(a.systems.length>0&&a.unknownHexes.length>0&&a.gates.length>0);
 assert.ok(a.systems.every(s=>s.bodies.length>=2&&s.bodies.length<=11));
 assert.ok(a.unknownHexes.every(h=>Object.keys(h).length===2));
 assert.throws(()=>generateGrandGalaxy({width:1,height:1,seed:0}));
});
test('database routes enforce ownership and scheduler persists gate status',async()=>{
 const {DatabaseSync}=await import('node:sqlite');
 const {readFileSync}=await import('node:fs');
 const {insertGrandCampaign,acceptGrandCampaign,advanceGrandCampaignTurn,loadGrandCampaign}=await import('../worker/grand-campaign-persistence.mjs');
 const {grandCampaignRoute}=await import('../worker/grand-campaign-routes.mjs');
 const sql=new DatabaseSync(':memory:');
 sql.exec("CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES('owner'),('player'),('other');");
 sql.exec(readFileSync(new URL('../migrations/20261218_grand_campaigns.sql',import.meta.url),'utf8'));
 const db={prepare(query){function bound(args=[]){return {bind:(...a)=>bound(a),first:async()=>sql.prepare(query).get(...args)??null,
  all:async()=>({results:sql.prepare(query).all(...args)}),run:async()=>({meta:{changes:Number(sql.prepare(query).run(...args).changes)}})};}return bound();},
  batch:async statements=>{sql.exec('BEGIN');try{for(const s of statements)await s.run();sql.exec('COMMIT');}catch(e){sql.exec('ROLLBACK');throw e;}}};
 try{
  await insertGrandCampaign(db,createGrandCampaign({id:'campaign',ownerId:'owner',playerId:'player'}),'hash');
  await acceptGrandCampaign(db,'campaign','player',0);
  const call=(actor,path,body)=>grandCampaignRoute({db,user:{id:actor},env:{GRAND_CAMPAIGN_ENABLED:'1'},
   path:'/api/grand-campaigns/campaign/'+path,req:new Request('https://example.test/',{method:'POST',body:JSON.stringify(body)})});
  const cmd={expectedRevision:1,type:'access',change:access('lock','west-gate','locked')};
  assert.equal((await call('other','geography',cmd)).status,404);
  assert.equal((await call('player','geography',cmd)).status,400);
  assert.equal((await call('owner','geography',cmd)).status,200);
  assert.equal((await call('owner','geography',cmd)).status,200);
  assert.equal((await call('player','route-quote',{from:'west',to:'east'})).status,200);
  assert.equal(await (await call('player','route-quote',{from:'west',to:'east'})).json(),null);
  assert.equal(await advanceGrandCampaignTurn(db,'campaign',2,1),3);
  assert.equal(await advanceGrandCampaignTurn(db,'campaign',2,1),3);
  const view=await loadGrandCampaign(db,'campaign','owner');
  assert.equal(view.geography.turn,1);assert.equal(view.geography.gates[0].access.mode,'locked');
 }finally{sql.close();}
});
test('multi-leg quotes and fees remain atomic when the traveller cannot pay',()=>{
 let s=rich();
 s.systems.find(x=>x.id==='frontier').bodies.push({id:'frontier-1',name:'Frontier I',kind:'terrestrial'});
 s.economy.bodies.push({...s.economy.bodies[0],id:'frontier-1'});
 s.systems.find(x=>x.id==='frontier').ownerEmpireId='alpha';
 s.geography.gates.push({id:'frontier-gate',systemId:'frontier',bodyId:'frontier-1',capacity:4,status:'active',readyTurn:0,fundedTurn:0,access:{mode:'open',beaconOnline:true,permits:[]}});
 s.geography.lanes=[{id:'a',a:'west-gate',b:'frontier-gate'},{id:'b',a:'frontier-gate',b:'east-gate'}];
 s=changeGrandGateAccess(s,'alpha',access('fee','west-gate','restricted',true,[{empireId:'beta',fee:10}]));
 const route=quoteGrandBeaconRoute(s,'beta','west','east');
 assert.deepEqual(route.systems,['west','frontier','east']);assert.equal(route.feePerShip,10);
 s.economy.accounts[1].balance.credits=1;
 const before=structuredClone(s);
 assert.throws(()=>recordGrandGateTransit(s,'beta',{id:'poor',from:'west',to:'east',ships:2}),/Insufficient/);
 assert.deepEqual(s,before);
});
