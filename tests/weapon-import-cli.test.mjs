import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,cp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {prepareShip} from '../scripts/import-ship.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
test('weapon CLI dry run, apply, duplicate rejection and isolation',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'b5w-weapon-'));
 try{
  await cp(fileURLToPath(new URL('../shared',import.meta.url)),join(dir,'shared'),{recursive:true});
  await mkdir(join(dir,'scripts'));
  await cp(fileURLToPath(new URL('../scripts/import-weapon.mjs',import.meta.url)),join(dir,'scripts/import-weapon.mjs'));
  const file=join(dir,'weapon.json'),dest=join(dir,'shared/imported-weapons.mjs');
  const id='stage22-synthetic-test';
  await writeFile(file,JSON.stringify({id,name:'Synthetic test only',class:'Plasma',modes:['Raking (5)'],powerRequired:3,maximumRange:null,rangePenaltyPerHex:-1,rangeHexesPerStep:1,fireControl:[2,1,-2],intercept:null,armingTurns:2,firingOptions:[{turns:2,shots:1,damageDice:{count:2,sides:10,bonus:3,perHex:-1}}],behaviours:[],source:{publication:'Synthetic fixture',reference:'Not official'}}));
  const run=(...args)=>JSON.parse(execFileSync(process.execPath,[join(dir,'scripts/import-weapon.mjs'),file,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']}));
  const before=await readFile(dest,'utf8');
  assert.equal(run().applied,false);assert.equal(await readFile(dest,'utf8'),before);
  assert.equal(run('--apply').applied,true);
  const {STAGED_WEAPON_CATALOG,WEAPON_CATALOG}=await import(pathToFileURL(join(dir,'shared/weapon-catalog.mjs')).href);
  assert.equal(STAGED_WEAPON_CATALOG[id].behaviour.armourMode,'half');
  assert.equal(STAGED_WEAPON_CATALOG[id].verification.readyForCombat,false);
  assert.equal(Object.hasOwn(WEAPON_CATALOG,id),false);
  const after=await readFile(dest,'utf8');assert.throws(()=>run('--apply'),/Duplicate|duplicate/);assert.equal(await readFile(dest,'utf8'),after);
  const ship=structuredClone(HULL_PROFILES.find(h=>h.id.includes('primus')));
  assert.throws(()=>prepareShip({...ship,id:'stage22-test-ship',selectable:false,automaticCombatReady:false,weapons:[{id,mounts:1}]}),/Unsupported ship weapon/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
