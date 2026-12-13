import {TERRAIN_DISPLAY_COLOURS,terrainPhysicalObjects} from './terrain-models.mjs';
// Scenario editor and map presentation: delegate validation and beam geometry.
import {MAP_PRESETS,boardContains,boardHexAt} from './battle-setup.mjs';
import {planetCrackerHexes,planetCrackerObjectCategory,PLANET_KILLER_ID} from './planet-cracker-beam.mjs';
import {validatePlanetCrackerScenario} from './planet-cracker-battle.mjs';
export const SCENARIO_OBJECT_KINDS=Object.freeze(['planet','moon','asteroid','comet','debris','physical-object','star','brown-dwarf','black-hole','neutron-star','white-dwarf','pulsar','zone','atmosphere','gravity','dust','nebula','meteor-swarm','electromagnetic-storm','dark-matter-cloud']);
export const SCENARIO_CELL_COLOURS=Object.freeze({physical:'#a7c6ed',stellar:'#ffd17a',zone:'#b894d9',...TERRAIN_DISPLAY_COLOURS,'shadow-energy-cloud':'#78b8a6',beam:'#ff6a43'});
export function newPlanetCrackerDraft(){return {enabled:false,readyTurn:'1',objects:[]};}
export function newScenarioObject(draft,mapPreset){
 const map=MAP_PRESETS[mapPreset];if(!map)throw RangeError('Unknown map');
 const used=new Set(draft.objects.map(x=>x.id));let n=1;while(used.has('scenario-object-'+n))n++;
 const p=boardHexAt(map,Math.floor(map.columns/2),Math.floor(map.rows/2));
 return {id:'scenario-object-'+n,kind:'planet',label:'Planet '+n,hexText:p.q+','+p.r,hazardIds:[]};
}
export function parseScenarioHexes(text){
 return text.trim().split(/\s*;\s*|\s*\n\s*/).map(t=>{const m=/^\s*(-?\d+)\s*,\s*(-?\d+)\s*$/.exec(t);if(!m)throw RangeError('Enter occupied hexes as q,r pairs separated by semicolons or new lines');return {q:Number(m[1]),r:Number(m[2])};});
}
export function planetCrackerStartOptions(draft,{mapPreset,environment,terrainType='clear-space',terrainHazards=[],shipIds=[],requiresScenario=false}){
 if(!draft.enabled){if(requiresScenario)throw RangeError('Enable the Planet-Cracker scenario before starting this fleet');return {};}
 if(environment!=='normal-space'||terrainType!=='clear-space'||terrainHazards.some(h=>h.type==='dark-matter-cloud'))throw RangeError('Planet-Cracker requires clear normal-space operations without dark matter');
 if(!/^\d+$/.test(draft.readyTurn))throw RangeError('Enter a positive whole ready turn');
 const autoIds=new Set(terrainPhysicalObjects(terrainHazards).flatMap(x=>x.hazardIds));
 if(draft.objects.some(o=>o.hazardIds?.some(id=>autoIds.has(id))))throw RangeError('Planet and moon hazards are linked automatically');
 const planetCrackerScenario=validatePlanetCrackerScenario({readyTurn:Number(draft.readyTurn),objects:draft.objects.map(({id,kind,label,hexText,hazardIds})=>({id,kind,label,hexes:parseScenarioHexes(hexText),hazardIds}))},{mapPreset,terrainHazards,shipIds});
 return {planetCrackerScenario};
}
export function deploymentPlanetCrackerOptions(entries){
 return entries.filter(e=>e.catalogId===PLANET_KILLER_ID&&Number.isSafeInteger(e.q)&&Number.isSafeInteger(e.r)&&Number.isInteger(e.facing)&&e.facing>=0&&e.facing<6).map((e,i)=>({shipId:'deployment-'+i,ready:true,hexes:planetCrackerHexes(e)}));
}
// These are presentation layers, not ships, and not submitted orders.
// Only caller-supplied owner-filtered options may be used in live battle.
export function scenarioMapCells(map,objects=[],options=[],selected){
 const cells=new Map();
 const at=p=>{if(!boardContains(map,p))return null;const key=p.q+','+p.r;if(!cells.has(key))cells.set(key,{q:p.q,r:p.r,objects:[],beam:false});return cells.get(key);};
 for(const object of objects){if(object.overlay===false)continue;const category=planetCrackerObjectCategory(object.kind);if(!category)continue;for(const p of object.hexes??[]){const cell=at(p);if(cell)cell.objects.push({id:object.id,label:object.label,category,...(object.terrainKind?{terrainKind:object.terrainKind}:{})});}}
 for(const option of options)if(option.ready&&(selected===undefined||option.shipId===selected))for(const p of option.hexes??[]){const cell=at(p);if(cell)cell.beam=true;}
 return [...cells.values()].map(c=>{const category=c.objects.some(o=>o.category==='stellar')?'stellar':c.objects.some(o=>o.category==='physical')?'physical':c.objects.length?'zone':null;const terrainKind=c.objects.find(o=>o.category===category&&Object.hasOwn(SCENARIO_CELL_COLOURS,o.terrainKind))?.terrainKind;return {...c,category,...(terrainKind?{terrainKind}:{})};});
}
