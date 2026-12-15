import {blackHoleField,isBlackHoleMap,blackHoleMapForField} from './black-hole-battlefield.mjs';
// Public scenario descriptor adapter; uses the existing revision-locked
// terrain JSON column. No schema migration and no per-command rule switches.
import {validateMapHazards} from './terrain-editor.mjs';
import {validateWhirlpool,validateHyperspaceWaveforms,validateRapidsFields,validateRapidsResistance} from './hyperspace-hazards.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
export const HYPERSPACE_HAZARD_TYPES=Object.freeze(['hyperspace-whirlpool','hyperspace-waveform','hyperspace-rapids']);
const fail=m=>{throw new RangeError(m)};
export function validateScenarioHazards(input=[],{mapPreset='standard',environment='normal-space',terrainType='clear-space',mode='multiplayer',privateFleets=false,owners=null}={}){
 if(!Array.isArray(input)||input.length>128)fail('Invalid scenario hazard list');
 const ids=new Set();
 for(const x of input){if(!x||typeof x.id!=='string'||!x.id||ids.has(x.id))fail('Invalid or duplicate scenario hazard ID');ids.add(x.id);}
 const advanced=input.filter(h=>HYPERSPACE_HAZARD_TYPES.includes(h.type)),ordinary=validateMapHazards(mapPreset,input.filter(h=>!HYPERSPACE_HAZARD_TYPES.includes(h.type))),board=MAP_PRESETS[mapPreset];
 if(!board)fail('Invalid scenario map');
 if(ordinary.some(h=>h.hexes.some(x=>!boardContains(board,x))||h.type==='gravity'&&h.source&&!boardContains(board,h.source)))fail('Terrain hazards must be inside the selected map');
 if((isBlackHoleMap(environment)?environment:null)!==blackHoleMapForField(blackHoleField(ordinary)))fail('Select the Black Hole map in Terrain And Hazards to configure its board-wide gravity');
 if(isBlackHoleMap(environment)&&terrainType!=='clear-space')fail('Black hole battlefield requires normal-space terrain');
 if(environment==='hyperspace'&&ordinary.length)fail('Only hyperspace whirlpools, waveforms and rapids are available in hyperspace');
 if(!advanced.length)return {hazards:ordinary,scenario:{terrainHazards:ordinary},experimental:false};
 if(environment!=='hyperspace'||terrainType!=='hyperspace'||mode!=='multiplayer'||privateFleets)fail('Hyperspace hazard trial requires public-fleet, human multiplayer hyperspace');
 if(ordinary.length||new Set(advanced.map(x=>x.type)).size!==1)fail('Combined environmental hazards are not accepted in this trial');
 const type=advanced[0].type,plain=advanced.map(({type,...h})=>h);
 let scenario={terrainHazards:[],hyperspaceCraftTrial:true},hazards;
 if(type==='hyperspace-whirlpool'){
  if(plain.length!==1)fail('Only one singularity is accepted');
  const w=validateWhirlpool(plain[0]);if(!boardContains(board,w.centre))fail('Whirlpool centre must be on the map');scenario.hyperspaceWhirlpool=w;hazards=[{type,...w}];
 }else if(type==='hyperspace-waveform'){
  const fields=validateHyperspaceWaveforms(plain);if(fields.some(f=>f.hexes.some(h=>!boardContains(board,h))))fail('Initial waveform hexes must be on the map');scenario.hyperspaceWaveforms=fields;hazards=fields.map(f=>({type,...f}));
 }else{
  // Published declarations are scenario-wide, announced by the players to
  // the host. Host records agreed declarations before Start; no live edits.
  const declared=plain[0].resistanceByOwner??{};
  if(!declared||Array.isArray(declared)||typeof declared!=='object'||Object.values(declared).some(n=>![0,1,2].includes(n)))fail('Invalid announced rapids resistance');
  if(plain.slice(1).some(f=>Object.hasOwn(f,'resistanceByOwner')))fail('Record resistance declarations once, on the first rapids field');
  const fields=validateRapidsFields(plain.map(({resistanceByOwner,...f})=>f));if(fields.some(f=>f.hexes.some(h=>!boardContains(board,h))))fail('Rapids hexes must be on the map');
  scenario.hyperspaceRapids=fields;scenario.rapidsResistance=owners?validateRapidsResistance(declared,owners):structuredClone(declared);
  hazards=fields.map((f,i)=>({type,...f,...(i===0&&Object.keys(declared).length?{resistanceByOwner:structuredClone(declared)}:{})}));
 }
 return {hazards,scenario,experimental:true};
}

// The map selection and specialist terrain must be persisted together; the
// ordinary graphical terrain builder does not accept these descriptors.
export function hyperspaceBattlefieldSettings(hazards,context){
 const checked=validateScenarioHazards(hazards,{...context,environment:'hyperspace',terrainType:'hyperspace'});
 return {mapEnvironment:'hyperspace',terrainType:'hyperspace',terrainHazards:checked.hazards};
}
