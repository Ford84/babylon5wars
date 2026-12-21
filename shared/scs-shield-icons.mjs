// Separate projection strength from physical projector/generator damage.
export function shieldIconValues(hull,damage){
 const field=damage?.regenerativeShields;
 return Object.entries(hull?.scs?.shieldIcons??{}).map(([face,{x,y}])=>{
  const maximum=field?.maximum?.[face]??hull.regenerativeShields.maxStrength[face];
  const strength=field?.strength?.[face]??maximum;
  return {face,x,y,strength,maximum};
 });
}
