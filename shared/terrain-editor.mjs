import {isGeneratedBlackHoleId,makeBlackHoleField,validateBlackHoleField,blackHoleField,blackHoleMapForField,isBlackHoleMap} from './black-hole-battlefield.mjs';
import {MAP_PRESETS,boardHexes,boardContains,boardHexAt} from './battle-setup.mjs';
import {validateTerrainHazards} from './terrain-hazards.mjs';
import {canonicalPlanetFootprint,isBlackHole,BLACK_HOLE_MODEL,sameFootprint,DEFAULT_PLANET_MODEL,planetaryEdgeHexes,TERRAIN_DISPLAY_COLOURS,hasContinentalDistance,isPlanetAtmosphere,withPlanetAtmospheres,continentalAtmosphere,PLANETOID_MODELS} from './terrain-models.mjs';
export {planetaryEdgeHexes};
export const BATTLEFIELD_TYPES=Object.freeze({'normal-space':'Normal Space',hyperspace:'Hyperspace',nebula:'Nebula','electromagnetic-storm':'Electromagnetic Storm','black-hole':'Black Hole','black-hole-close':'Black Hole – Close Proximity'});
export const TERRAIN_LABELS=Object.freeze({debris:'Debris Field',planet:'Planet',moon:'Moon / Planetoid',atmosphere:'Atmosphere',gravity:'Gravity Well',asteroid:'Asteroid Field',dust:'Dust Cloud',nebula:'Nebula (Local Visual Zone)','meteor-swarm':'Meteor Swarm','electromagnetic-storm':'Electromagnetic Storm (Local Zone)','dark-matter-cloud':'Dark Matter Cloud'});
export const TERRAIN_COLOURS=TERRAIN_DISPLAY_COLOURS;
const prefix='battlefield-storm:';
export const isGlobalStorm=h=>h?.type==='electromagnetic-storm'&&typeof h.id==='string'&&h.id.startsWith(prefix);
export const isGeneratedTerrain=h=>typeof h?.id==='string'&&(h.id.startsWith(prefix)||isGeneratedBlackHoleId(h)||isPlanetAtmosphere(h));
export function battlefieldType(game){
 if(game?.map_environment==='hyperspace')return 'hyperspace';
 const hole=blackHoleField(game?.terrain_hazards);if(hole)return blackHoleMapForField(hole);
 if(game?.terrain_type==='nebula')return 'nebula';
 if(game?.terrain_hazards?.some(isGlobalStorm))return 'electromagnetic-storm';
 return 'normal-space';
}
export function battlefieldSettings(type,mapPreset,localHazards=[],{blackHoleStrength=1}={}){
 if(!Object.hasOwn(BATTLEFIELD_TYPES,type)||!Object.hasOwn(MAP_PRESETS,mapPreset))throw RangeError('Invalid battlefield type or map');
 if(!Array.isArray(localHazards)||localHazards.some(h=>isGeneratedTerrain(h)))throw RangeError('Board-wide terrain IDs are reserved');
 const map=MAP_PRESETS[mapPreset],hazards=withPlanetAtmospheres(map,localHazards.map(h=>h?.type==='planet'?{...h,hexes:canonicalPlanetFootprint(map,h)}:h));
 if(isBlackHoleMap(type))hazards.push(makeBlackHoleField(map,blackHoleStrength,type));
 if(type==='electromagnetic-storm'){
  if(hazards.some(h=>h.type==='electromagnetic-storm'))throw RangeError('Remove local storm zones before choosing a board-wide electromagnetic storm');
  const cells=[...boardHexes(map)];
  for(let i=0;i<cells.length;i+=10000)hazards.push({id:prefix+(i/10000+1),type:'electromagnetic-storm',hexes:cells.slice(i,i+10000)});
 }
 return {mapEnvironment:type==='hyperspace'?'hyperspace':'normal-space',terrainType:type==='nebula'?'nebula':type==='hyperspace'?'hyperspace':'clear-space',terrainHazards:validateMapHazards(mapPreset,hazards)};
}
export function validateMapHazards(mapPreset,hazards){
 const map=MAP_PRESETS[mapPreset];if(!map)throw RangeError('Invalid terrain map');
 const checked=validateTerrainHazards(hazards),bodies=new Set(checked.filter(h=>['planet','moon'].includes(h.type)).map(h=>h.id));
 for(const h of checked){if(h.type==='atmosphere'&&h.bodyId&&checked.some(b=>b.id===h.bodyId&&isBlackHole(b)))throw RangeError('A black hole has no planetary atmosphere');if(h.bodyId!==undefined&&!bodies.has(h.bodyId))throw RangeError('Linked hazard requires an existing planet or moon');if(h.type==='planet'&&!sameFootprint(h.hexes,canonicalPlanetFootprint(map,h)))throw RangeError('Planet hexes must match its edge footprint');if(h.hexes.some(x=>!boardContains(map,x))||h.type==='gravity'&&h.source&&!boardContains(map,h.source))throw RangeError('Terrain hazards must be inside the selected map');if(new Set(h.hexes.map(hexKey)).size!==h.hexes.length)throw RangeError('Duplicate hexes in terrain zone');}
 // A preset is authoritative: never accept a forged/missing atmospheric footprint.
 const presetBodies=checked.filter(hasContinentalDistance);
 for(const body of presetBodies){
  const expected=continentalAtmosphere(map,body),linked=checked.filter(h=>h.type==='atmosphere'&&h.bodyId===body.id);
  if(linked.length!==Number(expected.hexes.length>0)||expected.hexes.length&&(!linked.some(h=>h.id===expected.id&&h.thickness===expected.thickness&&sameFootprint(h.hexes,expected.hexes))))throw RangeError('Atmosphere must match continental planet placement');
 }
 for(const air of checked.filter(isPlanetAtmosphere))if(!presetBodies.some(b=>air.bodyId===b.id&&air.id==='planet-air:'+b.id))throw RangeError('Generated atmosphere requires its continental planet');
 validateBlackHoleField(map,checked);
 return checked;
}
export const hexKey=p=>p.q+','+p.r;
export const hexDistance=(a,b)=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs((a.q+a.r)-(b.q+b.r)));
export function paintTerrainHexes(map,hexes,centre,radius=0,erase=false){
 if(!boardContains(map,centre)||!Number.isInteger(radius)||radius<0||radius>4)throw RangeError('Invalid terrain brush');
 const cells=new Map(hexes.map(p=>[hexKey(p),p]));
 for(let q=centre.q-radius;q<=centre.q+radius;q++)for(let r=centre.r-radius;r<=centre.r+radius;r++){
  const p={q,r};if(boardContains(map,p)&&hexDistance(p,centre)<=radius){if(erase)cells.delete(hexKey(p));else cells.set(hexKey(p),p);}
 }
 return [...cells.values()];
}
export function newTerrainZone(type,zones,map=MAP_PRESETS.standard){
 if(!['individual-asteroid','black-hole'].includes(type)&&!Object.hasOwn(TERRAIN_LABELS,type))throw RangeError('Invalid terrain zone type');
 let n=1;while(zones.some(h=>h.id==='terrain-'+n))n++;
 if(type==='black-hole')return {id:'terrain-'+n,type:'planet',modelId:BLACK_HOLE_MODEL.id,boardEdge:'bottom',curvature:0,hexes:planetaryEdgeHexes(map,'bottom',0)};
 if(type==='individual-asteroid')return {id:'terrain-'+n,type:'asteroid',modelId:'asteroid-01',asteroidRadius:0,asteroidRotation:0,hexes:[]};
 return {id:'terrain-'+n,type,hexes:[],...(type==='planet'?{modelId:DEFAULT_PLANET_MODEL,boardEdge:'bottom',curvature:0,hexes:planetaryEdgeHexes(map,'bottom',0)}:type==='moon'?{modelId:'planet-barren'}:type==='debris'?{strength:1}:type==='atmosphere'?{thickness:1}:type==='gravity'?{strength:1,edge:0}:type==='meteor-swarm'?{classModifier:0}:{})};
}

 // A placement is a new physical body, not another patch of the selected body.
 // Reuse an empty draft on its first click; subsequent clicks get fresh IDs.
 // Appearance may be shared, but linked gravity/atmosphere and hexes are not.
export function placeMoonInstance(map,zones,selectedId,centre,radius=0,appearance){
 const selected=zones.find(h=>h.id===selectedId&&h.type==='moon');
 if(!selected)throw RangeError('Select a Moon / Planetoid first');
 const modelId=appearance??selected.modelId;
 if(!Object.hasOwn(PLANETOID_MODELS,modelId))throw RangeError('Choose a selectable Moon / Planetoid appearance');
 const hexes=paintTerrainHexes(map,[],centre,radius);
 if(!selected.hexes.length)return {zones:zones.map(h=>h.id===selectedId?{...h,modelId,hexes}:h),selectedId};
 if(zones.length>=126)throw RangeError('Maximum number of local terrain features reached');
 const moon={...newTerrainZone('moon',zones,map),modelId,hexes};
 return {zones:[...zones,moon],selectedId:moon.id};
}

// Presentation only: describe the rules currently executed by terrain-
// physical, terrain-hazards, terrain-surface, terrain-hazard-events and
// dark-matter-battle. Do not imply unsupported tabletop mechanics are active.
export function terrainFeatureRules(zone,battlefield='normal-space'){
 if(!zone)return [];
 const resistance='Units with First One environmental resistance';
 if(isBlackHole(zone))return [
  'Entering the event horizon destroys any unit, with no crew survival roll. Occupied hexes block line of sight.',
  'Legacy black hole placement does not create a gravity field by itself. Use the dedicated Black Hole map for board-wide gravity.'
 ];
 switch(zone.type){
  case 'planet':case 'moon':
   if(zone.modelId==='planet-gas-giant'||zone.gasGiant===true)return [
    'Gas giants have no solid surface in the current simulator: their footprint does not cause surface crashes or block line of sight.',
    'Gravity may be configured separately; new automatic atmospheric placement is available on Continental planets.'
   ];
   return [
    'Solid surface hexes block line of sight. Ships entering the surface crash and are destroyed; crew survival is rolled separately.',
    'Fighters and shuttles may land if their remaining thrust is at least their speed and they are atmosphere-capable when atmosphere is present. Forced entry (such as gravity) causes a crash instead.',
    zone.type==='planet'&&zone.modelId===DEFAULT_PLANET_MODEL?'Atmospheric coverage is determined by planetary distance; gravity remains a separately configured linked hazard.':'Gravity may be configured separately. Existing legacy atmospheric hazards retain their saved effects.'
   ];
  case 'debris':return [
   'On entering each debris hex, roll 1D20 against the debris hit number: incoming defence × strength ÷ 3 (÷ 4 for agile ships; ÷ 5 for small craft), rounded to the nearest integer.',
   'On a hit, damage equals 1D10 + speed + hit number − roll (1D6 instead for small craft). Fighters are checked individually.',
   'Debris Strength increases both the chance of impact and the damage.'
  ];
  case 'atmosphere':return [
   'After movement, speed is reduced by the greatest effective Atmospheric Thickness crossed that turn, to a minimum of zero.',
   'Non-atmospheric craft take unarmoured damage equal to current speed × effective thickness for each entered atmospheric hex.',
   resistance+' reduce effective thickness by 1 (minimum 0). Linked atmosphere also affects landing eligibility.'
  ];
  case 'gravity':return [
   'At turn end, affected ships, fighters and shuttles are pulled up to Gravity Strength hexes towards the selected edge, point or attached body. This is displacement, not voluntary movement.',
   resistance+' reduce pull strength by 1 (minimum 0). Forced contact with a solid surface causes a crash.',
   ...(zone.source&&!zone.bodyId&&zone.physicalSource===true?['The selected physical source hex destroys units reaching it and blocks line of sight.']:[])
  ];
  case 'asteroid':return [
   'Asteroid hexes obstruct line of sight. Entering them causes an impact check: speed × 1D10 damage, with armour applying (raking damage for ships).',
   resistance+' use speed reduced by 2 for the damage calculation (minimum 0). Half-phased Shadow ships can pass through without asteroid impact.',
   ...(zone.modelId!==undefined?['Individual asteroids use the same hazard rules across their occupied footprint; rotation is visual only.']:[])
  ];
  case 'dust':return [
   'Dust damage is resolved after movement against the side facing the direction of travel. Armour applies.',
   'Ship damage is half current speed, rounded down. Small craft take one third of speed above 10, rounded down (minimum 0).',
   resistance+' reduce damage by 25% before rounding down.'
  ];
  case 'nebula':return [
   'Local Nebula zones are visual only: painting this feature does not activate local nebula combat or movement penalties.',
   battlefield==='nebula'?'The selected Nebula battlefield already applies its rules across the entire board, including outside this footprint.':'Select Nebula as the battlefield environment to apply nebula rules across the entire board.',
   'Board-wide nebula rules prevent EW allocations, reduce thruster/jinking capability, penalise fire control, damage, missile range and interception, and disable ordinary electromagnetic weapons. First One exceptions apply.'
  ];
  case 'meteor-swarm':return [
   'Each entered meteor hex triggers a 1D20 check against the unit-size chart (individual checks for fighters). Speed 4 or less gives −1; speed above 12 gives +1. The configured Meteor Hit Modifier also adjusts the roll.',
   'Each detected meteor inflicts 1D10 + current speed damage, with armour applying. Ships may use eligible reserved defensive guns to intercept detected meteors.',
   resistance+' subtract 2 from the meteor check.'
  ];
  case 'electromagnetic-storm':return [
   'At the start of each scheduled turn, units inside the zone suffer storm effects. Ships lose 1D6 sensors and 2D6 initiative; eligible ships also risk temporary power loss and electromagnetic system attacks.',
   'Small craft lose up to 1D3 offensive bonus (not below half the printed bonus, rounded up) and 2D6 initiative.',
   resistance+' reduce each effect roll by 1 (minimum 0) and are immune to storm power loss and system attacks. Leave Storm Turns blank to activate every turn.'
  ];
  case 'dark-matter-cloud':return [
   'Enemy units inside the cloud are concealed unless detected; contacts reveal limited position and class information rather than full ship details.',
   'Allocate EW to sensor pings from inside the cloud: normal range is 5 hexes per allocated EW point. Offensive EW costs increase with the age of the contact.',
   'Stale echoes restrict targeting; ballistic fire requires a current contact. First One environmental resistance doubles detection range while retaining normal reveal range and eligible jammer benefits.'
  ];
  case 'hyperspace-whirlpool':return [
   'Within 50 hexes of the singularity, units drift with the selected rotation before movement and one hex inward after movement.',
   'Directional manoeuvre thrust costs with/against the spiral are multiplied by ½/2 at range 1–10, ⅔/1.5 at range 11–30 and ¾/1.25 at range 31–50, rounded to the nearest integer.',
   'Entering the singularity triggers a modified 1D20 check: 4 or less rides the edge; 5–8 is flung away; 9–15 is expelled from the battle; 16+ is destroyed. Surviving outcomes can inflict speed- and size-based damage; fighters roll individually.',
   'First One hyperspace resistance subtracts 4 from the singularity roll. Only one whirlpool is supported.'
  ];
  case 'hyperspace-waveform':return [
   'A waveform occupies a straight row of hexes. It can remain stationary or move at its configured speed and direction after unit movement.',
   'Contact causes standard damage equal to (absolute unit speed + waveform speed) × size multiplier, rounded to the nearest integer; armour applies.',
   'Size multipliers: light fighter 0.5, medium fighter 0.75, heavy fighter or shuttle 1, medium ship or light combat vessel 2, heavy combat vessel 4, capital ship 6, enormous unit 10.',
   'Units with First One hyperspace resistance use the next smaller size category; light fighters with this resistance take no waveform damage.'
  ];
  case 'hyperspace-rapids':return [
   'Severity ranges from 1 to 10. Eligible directional acceleration, deceleration, slides and ordinary turns cost 10% less thrust per effective severity level with the flow, or 10% more against it, rounded to the nearest integer.',
   'At turn end, units in the field drift a number of hexes equal to effective severity in the selected flow direction. This is forced displacement, not voluntary movement.',
   'First One hyperspace resistance reduces effective severity by the agreed 0–2 levels for that owner (default 2, minimum severity 0). Other units use the full severity.',
   'Rapids fields cannot overlap one another.'
  ];
  default:return ['No gameplay rules summary is available for this terrain feature.'];
 }
}
