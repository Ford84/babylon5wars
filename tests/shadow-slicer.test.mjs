import test from 'node:test';
import assert from 'node:assert/strict';
import {isLightSlicer,slicerCharge,slicerFormula,slicerPenalty,slicerSegments,segmentedAttackId} from '../shared/shadow-slicer.mjs';
const budgets={1:4,2:6,3:8},h={"lastFiredTurn":-2,"lastActivatedTurn":-1};
const a=(order,dice,extra={})=>({shipId:'s',mountId:'m',gun:1,targetId:'t'+order,role:'offensive',mode:'Raking',order,rateOfFireTurns:3,slicerDice:dice,...extra});
const eq=(a,b)=>assert.deepEqual(a,b),throws=f=>assert.throws(f);
test("full charge and recharge",()=>{eq(slicerCharge(h,1),3);eq([2,3,4,5].map(t=>slicerCharge({lastFiredTurn:2,lastActivatedTurn:-1},t)),[0,1,2,3]);});
test("printed profiles and constant allocation",()=>{eq([1,2,3].map(t=>slicerFormula(t,budgets[t])),[{count:4,sides:10,bonus:4,perHex:0},{count:6,sides:10,bonus:6,perHex:0},{count:8,sides:10,bonus:8,perHex:0}]);});
test("ordered split and unique identity",()=>{const s=slicerSegments([a(4,3),a(1,2),a(3,3)],h,1);eq(s.map(x=>[x.order,x.slicerSegment,slicerPenalty(x.slicerSegment)]),[[1,1,0],[3,2,-1],[4,3,-2]]);eq(new Set(s.map(segmentedAttackId)).size,3);});
test("overspend, duplicate and defensive rejection",()=>{throws(()=>slicerSegments([a(1,5),a(2,4)],h,1));throws(()=>slicerSegments([a(1,3),a(1,3)],h,1));throws(()=>slicerSegments([a(1,4,{role:'defensive'})],h,1));throws(()=>slicerSegments([a(1,4,{slicerSegment:7})],h,1));});
test("single allocation and unused pool",()=>{eq(slicerSegments([a(1,undefined)],h,1)[0].slicerDice,8);eq(slicerSegments([a(1,2)],h,1)[0].slicerDice,2);throws(()=>slicerSegments([a(1,2,{rateOfFireTurns:1})],h,1));});
test("ordinary gun identity unchanged",()=>eq(segmentedAttackId({shipId:'s',mountId:'m',gun:2}),'s:m:2'));

test('cannot counterfeit the server segment index or spend uncharged dice',()=>{throws(()=>slicerSegments([a(1,2,{slicerSegment:1})],h,1));throws(()=>slicerSegments([a(1,2)],{lastFiredTurn:1,lastActivatedTurn:1},1));});
