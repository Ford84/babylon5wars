import test from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

test('source-backed SCS catalogue and placement checks',()=>{
 const root=fileURLToPath(new URL('../',import.meta.url));
 execFileSync('python3',['-m','unittest','discover','-s','tests/scs-catalogue'],{cwd:root,stdio:'pipe'});
});

test('weapon record cards cover the current weapon registry',async()=>{
 const {readFileSync}=await import('node:fs');
 const {WEAPON_CATALOG,STAGED_WEAPON_CATALOG,PLANET_CRACKER_CARD}=await import('../shared/weapon-catalog.mjs');
 const {Y_FIGHTER_MISSILE}=await import('../shared/weapons/y-fighter-missile.mjs');
 const {federationConstellationPhotonCard}=await import('../shared/federation-constellation-weapon-profiles.mjs');
 const extra=await Promise.all(['basic-fighter-missile','light-ballistic-torpedo','light-ion-torpedo']
  .map(id=>import('../shared/weapons/'+id+'.mjs').then(m=>m.default)));
 const saved=JSON.parse(readFileSync(new URL('../assets/scs-catalogue/weapon-records.json',import.meta.url),'utf8'));
 const current=JSON.parse(JSON.stringify({...STAGED_WEAPON_CATALOG,...WEAPON_CATALOG,...Object.fromEntries(
  [PLANET_CRACKER_CARD,Y_FIGHTER_MISSILE,...extra,federationConstellationPhotonCard()].map(w=>[w.id,w]))}));
 // Regenerate the catalogue when the authoritative records change.
 if(JSON.stringify(saved)!==JSON.stringify(current)) {
  const assert=await import('node:assert/strict');
  assert.deepEqual(saved,current);
 }
});
