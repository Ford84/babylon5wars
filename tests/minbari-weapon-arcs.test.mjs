import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkMountArc} from '../shared/weapon-targeting.mjs';
import {canonicalHexLaneArc} from '../shared/hex-lane-arcs.mjs';
const read=n=>JSON.parse(readFileSync(new URL('../ship-imports/'+n+'/ship.source.partial.json',import.meta.url),'utf8'));
const dir=[[1,-1],[1,0],[0,1],[-1,1],[-1,0],[0,-1]],mod=n=>(n+6)%6;
// Expected relative rays from original diagrams; independent of stored angles.
const groups={
 sharlin:[[[1,2,3,4,7,8,9,10,25],[5,0,1]],[[5,6,21,22,23,24],[2,3,4]],[[11,12,13],[4,5,0]],[[14,15],[3,4,5]],[[16,17,18],[0,1,2]],[[19,20],[1,2,3]]],
 tinashi:[[[1],[5,0,1]],[[8,9],[2,3,4]],[[2,4,6,10],[4,5,0]],[[3,5,7,11],[0,1,2]]]
};
for(const [name,g] of Object.entries(groups)){
 const h=read(name);
 test(name+' every original mount has correct bow-relative coverage through all facings and roll states',()=>{
  const seen=new Set();
  for(const [numbers,rays] of g)for(const number of numbers){
   const m=h.weaponMounts.find(x=>x.mountNumber===number);
   assert.ok(m);assert.equal(m.arc.verified,true);assert.equal(m.arc.coverageDegrees,120);assert.equal((m.arc.end-m.arc.start+360)%360,120);seen.add(number);
   for(let facing=0;facing<6;facing++)for(const rolled of [false,true])for(let i=0;i<6;i++){
    const [q,r]=dir[i],relative=mod(rolled?facing-i:i-facing),expected=rays.includes(relative);
    const shooter={id:'a',q:0,r:0,facing,public_state:{rolled}},target={id:'b',q:q*5,r:r*5,facing:0};
    assert.equal(checkMountArc({shooter,target,arc:m.arc}).allowed,expected,number+' facing '+facing+' ray '+i+' roll '+rolled);
   }
  }
  assert.equal(seen.size,h.weaponMounts.length);
 });
}
test('120-degree forward arc includes boundary lanes but not adjacent outside hexes',()=>{
 const arc=read('sharlin').weaponMounts[0].arc;
 for(let n=1;n<=10;n++){
  assert.equal(canonicalHexLaneArc({q:n,r:0,facing:0,arc}),true);
  assert.equal(canonicalHexLaneArc({q:n,r:1,facing:0,arc}),false);
  assert.equal(canonicalHexLaneArc({q:0,r:-n,facing:0,arc}),true);
  assert.equal(canonicalHexLaneArc({q:-1,r:-n,facing:0,arc}),false);
 }
});
test('same-hex fire still requires prior approach geometry',()=>{
 const arc=read('tinashi').weaponMounts[0].arc;
 const shooter={id:'a',q:0,r:0,facing:0},target={id:'b',q:0,r:0,facing:3};
 assert.equal(checkMountArc({shooter,target,arc}).allowed,false);
 for(const [q,r,allowed] of [[1,-1,true],[-1,1,false]])assert.equal(checkMountArc({shooter,target,arc,sameHexPrevious:{shooter:{q:0,r:0},target:{q,r}}}).allowed,allowed);
});
