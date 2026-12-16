// Independent published presentation profiles. Hyperspace keeps its original
// schema and database row so existing calibration and permissions survive.
import {MAP_ENVIRONMENTS,isMapEnvironment} from './map-environment.mjs';
import {blackHoleField,blackHoleMapForField} from './black-hole-battlefield.mjs';
import {HYPERSPACE_VISUAL_FIELDS} from './hyperspace-visual-settings.mjs';
const field=(label,min,max,step,value)=>Object.freeze({label,min,max,step,default:value});
const stars={intensity:field('Background Brightness',.1,3,.05,1),starDensity:field('Star Density',0,3,.05,1),starBrightness:field('Star Brightness',0,3,.05,1)};
const tint={red:field('Red',0,2,.05,1),green:field('Green',0,2,.05,1),blue:field('Blue',0,2,.05,1)};
const clouds={...stars,speed:field('Animation Speed',0,5,.05,.65),scale:field('Cloud Scale',.25,3,.05,1),turbulence:field('Turbulence',0,3,.05,1),density:field('Cloud Density',-.25,.25,.01,0),contrast:field('Contrast',.5,2,.05,1),glow:field('Cloud Glow',0,3,.05,1),...tint};
const hole={...stars,...tint,discGlow:field('Accretion Disc Glow',0,3,.05,1),discOpacity:field('Accretion Disc Opacity',0,1.75,.05,1),ringGlow:field('Photon Ring Glow',0,3,.05,1),particleGlow:field('Particle Brightness',0,3,.05,1)};
export const MAP_VISUAL_KINDS=Object.freeze(Object.keys(MAP_ENVIRONMENTS));
export const MAP_VISUAL_FIELDS=Object.freeze({'normal-space':Object.freeze({...stars,...tint}),hyperspace:HYPERSPACE_VISUAL_FIELDS,nebula:Object.freeze({...clouds}),'electromagnetic-storm':Object.freeze({...clouds,glow:field('Lightning Glow',0,3,.05,1)}),'black-hole':Object.freeze({...hole}),'black-hole-close':Object.freeze({...hole})});
export function mapVisualKind(environment,hazards=[]){const field=blackHoleField(hazards);return field?blackHoleMapForField(field):isMapEnvironment(environment)?environment:'normal-space';}
export function defaultMapVisualSettings(kind){if(!Object.hasOwn(MAP_VISUAL_FIELDS,kind))throw RangeError('Unknown map environment');return Object.fromEntries(Object.entries(MAP_VISUAL_FIELDS[kind]).map(([key,f])=>[key,f.default]));}
export function validateMapVisualSettings(kind,value){
 const fields=MAP_VISUAL_FIELDS[kind];if(!Object.hasOwn(MAP_VISUAL_FIELDS,kind)||!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!Object.hasOwn(fields,k)))throw RangeError('Invalid map visual settings');
 const result={};for(const [k,f] of Object.entries(fields)){const n=value[k];if(typeof n!=='number'||!Number.isFinite(n)||n<f.min||n>f.max)throw RangeError('Invalid '+f.label);result[k]=n;}return result;
}
export function readMapVisualSettings(kind,value){try{return validateMapVisualSettings(kind,value);}catch{return defaultMapVisualSettings(kind);}}
export function mapVisualPath(kind,editor=false){if(!Object.hasOwn(MAP_VISUAL_FIELDS,kind))throw RangeError('Unknown map environment');return (kind==='hyperspace'?'/hyperspace-visuals':'/map-visuals/'+kind)+(editor?'/editor':'');}
