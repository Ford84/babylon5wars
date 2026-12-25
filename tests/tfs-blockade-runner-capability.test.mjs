import test from 'node:test';
import assert from 'node:assert/strict';
import hull from '../shared/ships/tirrith/tfs-blockade-runner-v1-2e-rpp.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
test('Runner source profile satisfies activation capability contract',()=>{const report=shipCapabilityReport((({importContractVersion,verification,completeForAutomaticCombat,...raw})=>raw)(hull));assert.deepEqual(report.activation.blockers,[]);});

import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {sourceReviewFingerprint,verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {projectImportedActivation} from '../shared/ship-activation-registry.mjs';
test('Runner source-reviewed activation candidate passes real promotion verification',async()=>{
 const hash=url=>createHash('sha256').update(readFileSync(new URL('../public'+url,import.meta.url))).digest('hex');
 const evidence={approvalMode:'source-reviewed',hullId:hull.id,dataRevision:hull.dataRevision,sourceSha256:hull.source.sha256,sourceReview:'Raiders and Privateers printed pp28,87; source and functional artwork review documented in docs/tfs/blockade-runner-final-review.md and DEVELOPMENT_PLAN.md. Cargo rate 1 and end-on routing are implementation conventions; arc geometry interpreted from printed diagrams.',recordSha256:sourceReviewFingerprint(hull),assets:{schematic:hash(hull.scsImage),editable:hash(hull.scsImage.replace(/-v\\d+-schematic\\.svg$/,'-live.svg'))}};
 const candidate=projectImportedActivation(hull,{activations:{version:1,enabled:[hull.id]},reviewed:{version:1,records:{[hull.id]:evidence}}});
 assert.equal(candidate.selectable,true);assert.equal(candidate.automaticCombatReady,true);
 assert.deepEqual(await verifyActivation(candidate),[]);
 console.log('TFS_RUNNER_ACTIVATION_EVIDENCE '+JSON.stringify(evidence));
});
