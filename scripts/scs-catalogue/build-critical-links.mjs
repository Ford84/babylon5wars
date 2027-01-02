import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {criticalProfileForSystem} from '../../shared/critical-profiles.mjs';
import {criticalTableForSystem} from '../../shared/critical-tables.mjs';

const file=p=>fileURLToPath(new URL('../../assets/scs-catalogue/'+p,import.meta.url));
const weapons=JSON.parse(readFileSync(file('weapon-records.json'),'utf8'));
const kinds=['thruster','engine','drive','sensor','reactor','command','hangar','control',
 'weapon','shield','jammer','shield-generator','shield-projector','self-repair','energy-diffuser',
 'capacitor','aegis-sensor-pod','regenerative-projector','structure','warp-engine','pilot',
 'phasing-drive','reload-rack','jump-engine','cargo','passengers','quarters','tractor','grappling-claw',
 'regenerative-generator','unresolved'];
const data={version:1,profiles:{},byKind:{},byWeapon:{}};
function add(kind,weapon=null){
 const profile=criticalProfileForSystem(kind,weapon);
 if(!data.profiles[profile.id]){
  const rows=profile.status==='needs-review'?[]:criticalTableForSystem(kind,weapon);
  const p={...profile,rows};
  if(rows.length)p.displaySource='shared/critical-tables.mjs';
  if(profile.id==='reactor')p.variants={noContainmentBreach:criticalTableForSystem(kind,null,false,false)};
  if(profile.id==='engine')p.secondaryRows=criticalTableForSystem(kind,null,true);
  data.profiles[profile.id]=p;
 }
 return profile.id;
}
for(const kind of kinds)data.byKind[kind]=add(kind);
for(const [id,weapon] of Object.entries(weapons))data.byWeapon[id]=add('weapon',weapon);
const output=JSON.stringify(data,null,2)+'\n';
if(process.argv.includes('--check')){
 if(readFileSync(file('critical-links.json'),'utf8')!==output)throw Error('Stale critical links');
}else writeFileSync(file('critical-links.json'),output);
