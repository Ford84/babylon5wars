import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {moduleFeatures} from '../../../shared/module-features.mjs';
import {DESIGNER_VERSION} from '../version.mjs';
test('module manifest version matches runtime and explicit false or malformed switches fail closed',()=>{
 const m=JSON.parse(readFileSync(new URL('../module.json',import.meta.url),'utf8'));assert.equal(m.version,DESIGNER_VERSION);assert.equal(m.optional,true);
 assert.deepEqual(moduleFeatures().starshipDesigner,{enabled:true,experimentalBattles:true,balanceLaboratory:true});
 for(const v of ['false','0',false,'invalid',''])assert.deepEqual(moduleFeatures({STARSHIP_DESIGNER_ENABLED:v}).starshipDesigner,{enabled:false,experimentalBattles:false,balanceLaboratory:false});
 assert.deepEqual(moduleFeatures({STARSHIP_EXPERIMENTAL_BATTLES_ENABLED:'false'}).starshipDesigner,{enabled:true,experimentalBattles:false,balanceLaboratory:true});
});
