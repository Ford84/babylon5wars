import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TFS_FIGHTER_SHEETS,tfsFighterSheetMarkers} from '../shared/tfs-fighter-sheet.mjs';
for(const [type,capacity] of Object.entries(TFS_FIGHTER_SHEETS)){
 test(type+' original fighter damage overlay',()=>{
  const cells=JSON.parse(readFileSync(new URL('../public/images/fighters/'+type+'.cells.json',import.meta.url),'utf8'));
  assert.equal(cells.length,48*(capacity+2));
  const flight={flightType:type,fighters:[{slot:1,damage:2},{slot:2,damage:0,destroyed:true},{slot:3,damage:1,droppedOut:true}]};
  const marks=tfsFighterSheetMarkers(cells,[flight],type);
  assert.equal(marks.length,3*(capacity+2));
  assert.equal(marks.filter(m=>m.fighter===1&&m.marked).length,2);
  assert.equal(marks.filter(m=>m.fighter===2&&m.marked).length,capacity+1);
  assert.equal(marks.filter(m=>m.fighter===3&&m.marked).length,2);
  assert.equal(tfsFighterSheetMarkers(cells,[{...flight,flightType:'other'}],type).length,0);
  assert.equal(tfsFighterSheetMarkers(cells,[],type).length,0);
  assert.equal(tfsFighterSheetMarkers(cells,[null,flight],type).every(m=>m.flight===2),true);
 });
}
