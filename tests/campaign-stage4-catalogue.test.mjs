import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignFleetRules as rules} from '../shared/campaign-fleet.mjs';
import {newSetup,testCampaignDefinition,reduceSetup} from '../shared/campaign-setup.mjs';
import {campaignView} from '../shared/campaign-state.mjs';
import {refreshContacts} from '../shared/campaign-intelligence.mjs';
test('reviewed Vorchan and Primus sensor values map to Table 16 and private contacts',()=>{
 const s=newSetup({campaignId:'real-intel',ownerId:'p1',opponentId:'p2',seed:42,scenario:testCampaignDefinition(),creationFingerprint:'a'.repeat(64)});
 reduceSetup(s,{type:'deploy',ships:[{catalogId:'centauri-vorchan-v3-2e-sf',systemId:'west',hexId:'h-0-2'}]},'p1',rules);
 reduceSetup(s,{type:'accept'},'p2',rules);
 reduceSetup(s,{type:'deploy',ships:[{catalogId:'centauri-primus-v3-2e-sf',systemId:'east',hexId:'h-4-2'}]},'p2',rules);
 reduceSetup(s,{type:'start'},'p1',rules);
 assert.equal(rules.lookup(s.units[0].catalogId).sensorStrength,8);
 assert.equal(rules.lookup(s.units[1].catalogId).sensorStrength,10);
 for(const u of s.units)assert.equal(rules.detectionRank(u),1);
 s.taskForces[1].location={kind:'system',systemId:'west',hexId:'h-1-2'};refreshContacts(s,rules);
 const v=campaignView(s,'p1');assert.equal(v.contacts.length,1);assert.equal(v.contacts[0].confirmed,true);assert.equal(JSON.stringify(v).includes('centauri-primus-v3-2e-sf'),false);
});
