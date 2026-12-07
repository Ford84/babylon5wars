import test from 'node:test';import assert from 'node:assert/strict';
import {WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {independentGunCount,arrayBarrelCritical,loseArrayBarrel} from '../shared/independent-guns.mjs';
import {conventionalInterception} from '../shared/interception-policy.mjs';
import {rateReadiness} from '../shared/weapon-rate-of-fire.mjs';
test('Earth QPA is four independent standard particle beams, one shared turret, no overheating',()=>{
 const q=WEAPON_CATALOG['quad-particle-array'];
 assert.deepEqual([q.powerRequired,q.firingOptions[0].shots,q.damage,q.intercept,q.fireControl],[4,4,'1d10+6',-2,[4,4,4]]);
 assert.equal(independentGunCount(q),4);assert.equal(q.behaviour.overheat,undefined);
 for(let i=1;i<=4;i++)assert.equal(rateReadiness({weapon:q,history:{lastFiredTurn:1,lastActivatedTurn:1},turn:2}).ready,true);
 assert.equal(arrayBarrelCritical(q,19),false);assert.equal(arrayBarrelCritical(q,20),true);
 let lost=[];for(let i=1;i<=4;i++){const r=loseArrayBarrel(q,lost);lost=r.destroyedGuns;assert.equal(r.mountDestroyed,i===4);}assert.equal(new Set(lost).size,4);
 assert.equal(conventionalInterception([1,2,3,4].map(i=>({gunId:'q'+i,base:-2}))).total,-3);
});
