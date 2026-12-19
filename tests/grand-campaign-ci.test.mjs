import test from 'node:test';
import assert from 'node:assert/strict';
import {planPaths,GROUPS} from '../scripts/ci-plan.mjs';
import {BROWSER_SUITES} from '../scripts/ci-browser-suites.mjs';
test('grand campaign changes select persistence and the independent browser acceptance',()=>{
 const plan=planPaths(['worker/grand-campaign-routes.mjs','src/GrandCampaignScreen.jsx']);
 assert.equal(plan.mode,'fast');
 assert.ok(plan.groups.includes('grand-campaign'));
 for(const n of ['grand-campaign-multiplayer','grand-campaign-d1','grand-campaign-turn-board','grand-campaign-ui'])
  assert.ok(plan.domainPlan.tests.includes('tests/'+n+'.test.mjs'),n);
 assert.deepEqual(Object.keys(BROWSER_SUITES),GROUPS);
 assert.ok(BROWSER_SUITES['grand-campaign'].cases.some(c=>c.script==='grand-campaign-browser-acceptance.mjs'));
});
