import test from 'node:test';
import assert from 'node:assert/strict';
import hull from '../shared/ships/tirrith/tfs-blockade-runner-v1-2e-rpp.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
test('Runner source profile satisfies activation capability contract',()=>{const report=shipCapabilityReport((({importContractVersion,verification,completeForAutomaticCombat,...raw})=>raw)(hull));assert.deepEqual(report.activation.blockers,[]);});
