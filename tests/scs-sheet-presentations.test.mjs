import test from 'node:test';
import assert from 'node:assert/strict';
import battlewagon from '../shared/ships/raider/raider-battlewagon-v3-2e-sf.mjs';
import {withPreservedSheet} from '../shared/scs-sheet-presentations.mjs';

test('preserved sheet transforms presentation coordinates without changing the reviewed record',()=>{
 const before=JSON.stringify(battlewagon),sheet=withPreservedSheet(battlewagon);
 assert.equal(battlewagon.scsImage,'/images/raider-battlewagon-v3-2e-sf-v3-schematic.svg');
 assert.equal(sheet.scsImage,'/images/raider-battlewagon-v4-schematic.svg');
 const transform=([x,y,X,Y])=>[x*.75+60,y*.75+107.5,X*.75+60,Y*.75+107.5].map(n=>Math.round(n*1e6)/1e6);
 let count=0;
 for(let i=0;i<battlewagon.scs.systems.length;i++){
  const original=battlewagon.scs.systems[i],shown=sheet.scs.systems[i];
  assert.equal(shown.id,original.id);
  assert.equal(shown.armour,original.armour);
  assert.equal(shown.weaponCardId,original.weaponCardId);
  for(let j=0;j<original.damageBoxes.length;j++){
   assert.equal(shown.damageBoxes[j].id,original.damageBoxes[j].id);
   assert.deepEqual(shown.damageBoxes[j].rect,transform(original.damageBoxes[j].rect));count++;
  }
 }
 assert.equal(count,522);
 for(let i=0;i<battlewagon.smallCraftDamageTracks.ordinaryShuttles.length;i++){
  const original=battlewagon.smallCraftDamageTracks.ordinaryShuttles[i];
  const shown=sheet.smallCraftDamageTracks.ordinaryShuttles[i];
  original.forEach((c,j)=>{assert.equal(shown[j].id,c.id);assert.deepEqual(shown[j].rect,transform(c.rect));});
 }
 assert.deepEqual(sheet.weaponMounts,battlewagon.weaponMounts);
 assert.equal(JSON.stringify(battlewagon),before);
 assert.equal(withPreservedSheet(sheet),sheet);
 const other={...battlewagon,id:'other'};assert.equal(withPreservedSheet(other),other);
});
