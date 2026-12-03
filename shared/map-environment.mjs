export const MAP_ENVIRONMENTS=Object.freeze({
 'normal-space':Object.freeze({label:'Normal Space',background:'/images/maps/normal-space.webp',fallback:'#03050b',grid:'#536b87'}),
 hyperspace:Object.freeze({label:'Hyperspace',background:'/images/maps/hyperspace.webp',fallback:'#240404',grid:'#b6a0a0'})
});
export const DEFAULT_MAP_ENVIRONMENT='normal-space';
export function isMapEnvironment(value){return typeof value==='string'&&Object.hasOwn(MAP_ENVIRONMENTS,value);}
export function mapEnvironment(value){return MAP_ENVIRONMENTS[isMapEnvironment(value)?value:DEFAULT_MAP_ENVIRONMENT];}
