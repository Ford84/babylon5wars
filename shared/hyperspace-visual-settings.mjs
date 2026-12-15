// Presentation only; all values bounded independently of tactical graphics quality.
export const HYPERSPACE_VISUAL_FIELDS=Object.freeze({
 intensity:{label:'Brightness',min:.1,max:1.4,step:.01,default:.85},
 speed:{label:'Animation Speed',min:0,max:3,step:.05,default:.65},
 scale:{label:'Cloud Scale',min:1,max:12,step:.1,default:5.3},
 turbulence:{label:'Turbulence',min:0,max:5,step:.05,default:2.5},
 density:{label:'Cloud Density',min:-.2,max:.2,step:.01,default:0},
 contrast:{label:'Contrast',min:.5,max:2,step:.05,default:1},
 glow:{label:'Filament Glow',min:0,max:2,step:.05,default:1},
 red:{label:'Red',min:0,max:1.5,step:.01,default:1},
 green:{label:'Green',min:0,max:1.5,step:.01,default:1},
 blue:{label:'Blue',min:0,max:1.5,step:.01,default:1}
});
export const HYPERSPACE_VISUAL_DEFAULTS=Object.freeze(Object.fromEntries(Object.entries(HYPERSPACE_VISUAL_FIELDS).map(([k,f])=>[k,f.default])));
export function validateHyperspaceVisualSettings(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!Object.hasOwn(HYPERSPACE_VISUAL_FIELDS,k)))throw RangeError('Invalid hyperspace visual settings');
 const settings={};
 for(const [k,f] of Object.entries(HYPERSPACE_VISUAL_FIELDS)){
  const n=value[k];if(typeof n!=='number'||!Number.isFinite(n)||n<f.min||n>f.max)throw RangeError('Invalid '+f.label);
  settings[k]=n;
 }
 return settings;
}
export function readHyperspaceVisualSettings(value){try{return validateHyperspaceVisualSettings(value);}catch{return {...HYPERSPACE_VISUAL_DEFAULTS};}}
