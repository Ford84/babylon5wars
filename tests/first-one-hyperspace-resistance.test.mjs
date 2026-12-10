import test from 'node:test';
import assert from 'node:assert/strict';
import {hyperspaceCurrentForUnit,hyperspaceWhirlpoolRoll,hyperspaceWaveformSize,hyperspaceRapidsSeverity} from '../shared/hyperspace-currents.mjs';
const profile={firstOne:{technology:true,capabilities:{hyperspaceResistance:true}}};
test('current resistance uses no effect, ignored shift ranges and ten percent speed loss',()=>{
 assert.equal(hyperspaceCurrentForUnit({roll:14,thrusterPenalty:1},profile).thrusterPenalty,0);
 assert.equal(hyperspaceCurrentForUnit({roll:16,shiftRoll:7,turnSteps:-1,speedPercent:100},profile).turnSteps,0);
 assert.equal(hyperspaceCurrentForUnit({roll:18,speedPercent:80},profile).speedPercent,90);
 assert.equal(hyperspaceCurrentForUnit({roll:20,shiftRoll:18,turnSteps:1,speedPercent:80},profile).turnSteps,0);
});
test('whirlpool, waveform and rapids resistance are adjustable per scenario',()=>{
 assert.equal(hyperspaceWhirlpoolRoll(8,profile,{otherBonuses:2}),6);
 assert.equal(hyperspaceWaveformSize('capital',profile),'heavy_combat');
 assert.equal(hyperspaceWaveformSize('fighter',profile),'none');
 assert.equal(hyperspaceRapidsSeverity(4,profile),2);
 assert.equal(hyperspaceRapidsSeverity(4,profile,{resistanceLevels:0}),4);
 assert.equal(hyperspaceRapidsSeverity(4,profile,{resistanceLevels:1}),3);
});
test('ordinary units do not receive hyperspace resistance',()=>{
 const ordinary={firstOne:{technology:true,capabilities:{}}};
 assert.equal(hyperspaceWhirlpoolRoll(8,ordinary),8);
 assert.equal(hyperspaceWaveformSize('capital',ordinary),'capital');
 assert.equal(hyperspaceRapidsSeverity(4,ordinary),4);
});

test('printed shift exceptions apply to every secondary roll including combined current; capability opt-out wins',()=>{
 const off={firstOne:{technology:true,capabilities:{hyperspaceResistance:false}}};
 for(const roll of [16,17,20])for(let secondary=1;secondary<=20;secondary++){
  const current={roll,shiftRoll:secondary,turnSteps:secondary<=10?-1:1,speedPercent:roll===20?80:100};
  const r=hyperspaceCurrentForUnit(current,profile);
  assert.equal(r.turnSteps,secondary%10>=6||secondary%10===0?0:current.turnSteps);
  assert.equal(r.speedPercent,roll===20?90:100);
  assert.equal(hyperspaceCurrentForUnit(current,off),current);
  assert.equal(current.speedPercent,roll===20?80:100);
 }
});
