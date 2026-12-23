// Raiders, Pirates & Privateers, Blockade Runner SCS: no forward/aft hits.
// Rotate ordinary HCV chart geometry by 90 degrees; end-on choice is
// provisional until a specific published clarification is identified.
export const SIDE_ONLY_HIT_ROUTING='side-only';
export function sideOnlyFacing(arc,choice=null){
 const side=arc.startsWith('port')?'port':arc.startsWith('starboard')?'starboard':null;
 if(side)return {section:side,requiresChoice:false};
 if(!['forward','aft'].includes(arc))throw new RangeError('Invalid side-only hull bearing');
 return ['port','starboard'].includes(choice)?{section:choice,requiresChoice:false}:{requiresChoice:true,choices:['port','starboard']};
}
export function sideOnlyPiercing(arc,choice=null){
 const f=sideOnlyFacing(arc,choice);
 if(f.requiresChoice)return null;
 return ['port','starboard'].includes(arc)?[f.section,'primary',f.section==='port'?'starboard':'port']:[f.section,'primary'];
}
