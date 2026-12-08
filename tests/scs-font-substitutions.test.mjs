import test from 'node:test';
import assert from 'node:assert/strict';
import {scsFontSubstitution} from '../src/scs-font-substitutions.mjs';
test('only named unavailable ancillary SCS fonts use explicit City substitution',()=>{
 for(const name of ['Arial','Myriad Pro','"Myriad Pro", sans-serif',"'Arial',sans-serif"])assert.equal(scsFontSubstitution(name),'City');
 for(const name of ['City','City Medium','City Medium Italic','Badloc ICG','Engravers Gothic BT','OCR-A BT','Omni Black','Unrecognised Font',null])assert.equal(scsFontSubstitution(name),null);
});
