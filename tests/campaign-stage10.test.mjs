import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleFeatures} from '../shared/module-features.mjs';
import {campaignRoute} from '../worker/campaign-routes.mjs';
import {campaignActions,orderFromFleet,fleetOrders,sameOrders,adjacentHexes,targetsFor,missionsFor,requestFor,mapMarks,campaignResultLabel,shipDraft} from '../src/campaign-ui.mjs';
const location=(hexId='h-0-0')=>({kind:'system',systemId:'west',hexId});
const fleet={id:'own-fleet',ownerId:'p1',location:location(),mission:'combat'};
const v={id:'campaign-1',revision:4,pulse:1,status:'active',definition:{visibility:'secret',missions:true,maxPulses:3,facilities:[],objectives:[]},participants:[{id:'p1',role:'owner'},{id:'p2',role:'player'}],taskForces:[fleet],orders:[],contacts:[{id:'contact-1',location:location(),confirmed:false,types:['ship']}],visibleFleets:[{id:'hidden-enemy',location:location()}],movement:{locked:[]}};
test('campaign capability discovery matches server default-off behaviour',()=>{
 for(const value of [undefined,false,'false','0','unexpected',''])assert.equal(moduleFeatures({TACTICAL_CAMPAIGN_ENABLED:value}).tacticalCampaign.enabled,false);
 for(const value of [true,'true','1'])assert.equal(moduleFeatures({TACTICAL_CAMPAIGN_ENABLED:value}).tacticalCampaign.enabled,true);
 assert.equal(moduleFeatures().starshipDesigner.enabled,true);
});
test('secret maps and pursuit use only the authorised contacts; open maps use visible fleets',()=>{
 assert.deepEqual(mapMarks(v,'west','h-0-0').visible,[]);
 assert.equal(mapMarks(v,'west','h-0-0').contacts[0].id,'contact-1');
 assert.deepEqual(targetsFor(v,fleet).map(c=>c.id),['contact-1']);
 const open={...v,definition:{...v.definition,visibility:'open'}};
 assert.equal(mapMarks(open,'west','h-0-0').contacts.length,0);assert.equal(targetsFor(open,fleet)[0].id,'hidden-enemy');
});
test('fleet orders strip server metadata, preserve authorised target references and compare saved drafts',()=>{
 const saved={id:'server-order',ownerId:'p1',pulse:2,taskForceId:fleet.id,mission:'combat',path:[],jump:{routeId:'r',destinationId:'east',destinationHexId:'h-1-1'}};
 const o=orderFromFleet(fleet,saved);assert.deepEqual(o,{taskForceId:fleet.id,mission:'combat',path:[],jump:{routeId:'r',destinationHexId:'h-1-1'}});
 assert.equal(sameOrders([o],[saved]),true);assert.equal(sameOrders([o],[]),false);
 assert.deepEqual(fleetOrders({...v,orders:[saved]}),[o]);
 assert.deepEqual(fleetOrders(v,{[fleet.id]:{...o,jump:undefined,mission:'intercept',targetId:'contact-1'}}),[{taskForceId:fleet.id,mission:'intercept',path:[],targetId:'contact-1'}]);
});
test('adjacent movement and transit, retreat and towing restrictions',()=>{
 const system={hexes:[{id:'h-0-0',q:0,r:0},{id:'h-1-0',q:1,r:0},{id:'h-0-1',q:0,r:1},{id:'h-1-1',q:1,r:1}]};
 assert.deepEqual(adjacentHexes(system,'h-0-0').map(h=>h.id),['h-1-0','h-0-1']);
 assert.deepEqual(missionsFor(v,{...fleet,retreat:{}}),['combat']);
 assert.deepEqual(missionsFor(v,{...fleet,towLossId:'loss'}),['combat']);
 const transit={...fleet,mission:'convoy',location:{kind:'transit',destinationId:'east',remaining:2}};
 assert.deepEqual(missionsFor(v,transit),['convoy']);assert.equal(orderFromFleet(transit).mission,'convoy');
});
test('service actions precede movement orders and completion is read-only',()=>{
 assert.deepEqual(campaignActions(v,'p1'),{orders:true,service:true,locked:false,finalise:false});
 assert.equal(campaignActions({...v,orders:[{taskForceId:fleet.id}]},'p1').service,false);
 assert.equal(campaignActions({...v,movement:{locked:['p1']}},'p1').orders,false);
 assert.equal(campaignActions({...v,status:'completed'},'p1').service,false);
 assert.equal(campaignActions({...v,pulse:3},'p1').finalise,true);
 assert.equal(campaignResultLabel({status:'completed'}),'Invitation Closed');assert.equal(campaignResultLabel({status:'completed',result:{outcome:'victory'}}),'Victory');
});
test('revisioned envelope, stable retry and server-only battle outcome',()=>{
 const command={type:'orders',pulse:2,orders:fleetOrders(v)};
 const r=requestFor(v,'movement',command,'stable-command');
 assert.deepEqual(r,{path:'/campaigns/campaign-1/movement',body:{commandId:'stable-command',expectedRevision:4,command}});
 assert.deepEqual(requestFor(v,'aftermath',{encounterId:'e',winner:'p1'},'id').body,{encounterId:'e',expectedRevision:4});
 assert.deepEqual(shipDraft({catalogId:'hull',purchase:{fighterFlights:{f:1}}},fleet),{fighterFlights:{f:1},catalogId:'hull',systemId:'west',hexId:'h-0-0'});
});
test('opponent lookup is authenticated, exact-name only and feature gated',async()=>{
 let queries=0;
 const db={prepare(sql){assert.match(sql,/display_name=\? COLLATE NOCASE AND id<>\?/);return {bind(name,actor){queries++;return {async first(){return name.toLowerCase()==='opponent'&&actor==='p1'?{id:'p2',display_name:'Opponent'}:null;}};}};}};
 const call=async(name,user={id:'p1'},enabled=true)=>campaignRoute({req:new Request('https://local.test/api/campaigns/opponent',{method:'POST',body:JSON.stringify({name})}),path:'/api/campaigns/opponent',env:{TACTICAL_CAMPAIGN_ENABLED:enabled},db,user},{});
 assert.equal((await call('Opponent',null)).status,401);
 assert.equal((await call('Opponent',{id:'p1'},false)).status,404);assert.equal(queries,0);
 assert.equal((await call('')).status,400);assert.equal((await call('Opp')).status,404);
 assert.deepEqual(await (await call(' opponent ')).json(),{id:'p2',name:'Opponent'});
});
