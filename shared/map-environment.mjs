export const MAP_ENVIRONMENTS=Object.freeze({
 'normal-space':Object.freeze({label:'Normal Space',background:'/images/maps/normal-space.webp',fallback:'#03050b',grid:'#536b87'}),
 hyperspace:Object.freeze({label:'Hyperspace',background:'/images/maps/hyperspace.webp',fallback:'#240404',grid:'#b6a0a0'}),
 nebula:Object.freeze({label:'Nebula',background:'/images/maps/nebula.webp',fallback:'#070913',grid:'#8d9db6'}),
 'electromagnetic-storm':Object.freeze({label:'Electromagnetic Storm',background:'/images/maps/electromagnetic-storm.webp',fallback:'#030815',grid:'#89a9c9'}),
 'black-hole':Object.freeze({label:'Black Hole',background:'/images/maps/normal-space.webp',fallback:'#03050b',grid:'#8d786c'}),
 'black-hole-close':Object.freeze({label:'Black Hole – Close Proximity',background:'/images/maps/normal-space.webp',fallback:'#03050b',grid:'#8d786c'})
});
export const DEFAULT_MAP_ENVIRONMENT='normal-space';
export function isMapEnvironment(value){return typeof value==='string'&&Object.hasOwn(MAP_ENVIRONMENTS,value);}
export function mapEnvironment(value){return MAP_ENVIRONMENTS[isMapEnvironment(value)?value:DEFAULT_MAP_ENVIRONMENT];}
