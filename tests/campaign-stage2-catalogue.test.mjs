import test from 'node:test';
import assert from 'node:assert/strict';
import {newSetup,testCampaignDefinition,reduceSetup} from '../shared/campaign-setup.mjs';
import {campaignFleetRules} from '../shared/campaign-fleet.mjs';
import {optionalModuleRoute} from '../worker/optional-modules.mjs';
const VORCHAN='centauri-vorchan-v3-2e-sf',PRIMUS='centauri-primus-v3-2e-sf';
const setup=(year=2259)=>newSetup({campaignId:'catalogue-fixture',ownerId:'p1',opponentId:'p2',seed:123,scenario:{...testCampaignDefinition(),year},creationFingerprint:'a'.repeat(64)});
const deploy=(catalogId,side)=>({type:'deploy',ships:[{catalogId,systemId:side==='alpha'?'west':'east',hexId:side==='alpha'?'h-0-2':'h-4-2'}]});
test('real catalogue: reviewed hulls, source CP, date restrictions and combined legal deployment',()=>{
 const s=setup();const r=campaignFleetRules;
 assert.equal(r.lookup(VORCHAN).combatPoints,360);assert.equal(r.lookup(PRIMUS).combatPoints,830);
 reduceSetup(s,deploy(VORCHAN,'alpha'),'p1',r);
 reduceSetup(s,{type:'accept'},'p2',r);
 reduceSetup(s,deploy(PRIMUS,'beta'),'p2',r);
 assert.equal(s.units.find(u=>u.ownerId==='p1').combatPoints,360);
 assert.equal(s.units.find(u=>u.ownerId==='p2').combatPoints,830);
 reduceSetup(s,{type:'start'},'p1',r);assert.equal(s.status,'active');
 assert.throws(()=>reduceSetup(setup(2159),deploy(VORCHAN,'alpha'),'p1',r),RangeError);
 assert.throws(()=>reduceSetup(setup(),deploy('unknown-campaign-hull','alpha'),'p1',r),RangeError);
});
test('optional module routing: campaign remains inaccessible unless explicitly enabled',async()=>{
 const req=new Request('https://local.test/api/campaigns');
 const disabled=await optionalModuleRoute({path:'/api/campaigns',req,env:{},user:{id:'p1'}});
 assert.equal(disabled.status,404);
 assert.equal(await optionalModuleRoute({path:'/api/other',req,env:{}}),null);
});
