import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {CHURIO_BATTLE_DAMAGE,captureChurioAmmunition,captureChurioCraft} from '../shared/churio-battle-damage.mjs';
import {CHURIO_ROSTER} from '../shared/fleet-presets.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';

const parse=x=>typeof x==='string'?JSON.parse(x):x;
export function prepareChurioPreset(exported,shipIds){
 if(exported?.format!=='b5w-stage1-v1'||exported.game?.status!=='finished')throw new RangeError('A finished battle host export is required');
 if(!Array.isArray(shipIds)||![5,7].includes(shipIds.length)||new Set(shipIds).size!==shipIds.length)throw new RangeError('Supply five legacy or seven distinct ship IDs in preset order');
 if(shipIds.length===5&&CHURIO_BATTLE_DAMAGE.length>5)throw new RangeError('Legacy export cannot replace seven-vessel condition records');
 let owner;
 return shipIds.map((id,slot)=>{
  const ship=exported.ships?.find(s=>s.id===id),roster=CHURIO_ROSTER[slot],expected={hullId:roster.catalogId,label:CHURIO_BATTLE_DAMAGE[slot]?.label??roster.vesselName};
  if(!ship)throw new RangeError('Missing ship at slot '+slot);
  const trial=parse(ship.private_state_json)?.trial;
  if(trial?.libraryId!==expected.hullId||!trial.condition?.damage)throw new RangeError('Wrong hull or missing condition at slot '+slot);
  const name=trial.vesselName;
  if((shipIds.length===7||name!==undefined)&&name!==roster.vesselName)throw new RangeError('Wrong vessel name at slot '+slot);
  owner??=ship.owner_id;
  if(ship.owner_id!==owner)throw new RangeError('All ships must belong to the same fleet');
  const {damage,effects}=trial.condition;
  if(damage.shipDestroyed)throw new RangeError('Destroyed ship at slot '+slot+' requires a replacement decision');
  if(damage.criticalCandidates?.length)throw new RangeError('Unresolved criticals at slot '+slot);
  const hull=hullProfile(expected.hullId);
  if(trial.shipDataRevision!==hull.dataRevision)throw new RangeError('Hull revision changed at slot '+slot);
  const entry={hullId:expected.hullId,label:expected.label,marked:Object.fromEntries(Object.entries(damage.tracks).filter(([,t])=>t.marked>0).map(([k,t])=>[k,t.marked])),effects:structuredClone(effects),destroyedSections:[...(damage.destroyedSections??[])],sectionsLost:[...(damage.sectionsLost??[])]};
  // Validate every marked track against the registered hull before writing.
  const check=structuredClone(newCondition(hull.id));
  for(const [systemId,marked] of Object.entries(entry.marked)){
   const system=hull.scs.systems.find(s=>s.id===systemId);
   if(!system||!check.damage.tracks[systemId]||!Number.isInteger(marked)||marked>system.boxes)throw new RangeError('Invalid damage at slot '+slot+': '+systemId);
  }
  if(!effects||!Array.isArray(damage.destroyedSections))throw new RangeError('Incomplete condition at slot '+slot);
  if(damage.armourLoss){for(const [id,loss] of Object.entries(damage.armourLoss)){const system=hull.scs.systems.find(s=>s.id===id);if(!system||!Number.isInteger(loss)||loss<0||loss>system.armour)throw new RangeError('Invalid armour loss at slot '+slot);}
   entry.armourLoss=structuredClone(damage.armourLoss);}
  if(shipIds.length===7){entry.vesselName=roster.vesselName;
   entry.condition=structuredClone(trial.condition);
   entry.ammunition=captureChurioAmmunition(trial,hull);
   entry.craft=captureChurioCraft(exported.craftInventory,id);
   if([...entry.craft.fighterFlights,...entry.craft.shuttles].some(c=>c.status==='deployed'))throw new RangeError('Unrecovered craft at slot '+slot+' require a recovery decision');
   entry.reserves=Object.fromEntries(['ammunitionReserve','ammunitionReserves','yMissileReserve','marineReserve'].filter(key=>Object.hasOwn(trial,key)).map(key=>[key,structuredClone(trial[key])]));
  }
  return entry;
 });
}

async function main(args){
 const file=args[0],ids=args[1]?.split(','),apply=args[2]==='--apply';
 if(!file||!ids||args.length>3||args[2]&&!apply)throw new Error('Usage: node scripts/update-churio-preset.mjs EXPORT.json ID1,ID2,ID3,ID4,ID5[,ID6,ID7] [--apply]');
 const entries=prepareChurioPreset(JSON.parse(await readFile(file,'utf8')),ids);
 if(!apply){console.log(JSON.stringify(entries,null,2));return;}
 const target=new URL('../shared/churio-battle-damage.mjs',import.meta.url);
 const source=await readFile(target,'utf8');
 const pattern=/export const CHURIO_BATTLE_DAMAGE = [\s\S]*?;\n/;
 if(!pattern.test(source))throw new Error('Preset data declaration not found');
 const updated=source.replace(pattern,'export const CHURIO_BATTLE_DAMAGE = '+JSON.stringify(entries,null,2)+';\n');
 await writeFile(target,updated);
 console.log('Updated Churio preset entries for 01/05/2258 only. Review the diff before committing.');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 main(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1;});
}
