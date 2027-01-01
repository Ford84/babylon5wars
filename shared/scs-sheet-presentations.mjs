// Presentation coordinates for the source-preserving Battlewagon sheet.
// Reviewed source records remain in their original coordinate system.
const battlewagon='raider-battlewagon-v3-2e-sf';
const original='/images/raider-battlewagon-v3-2e-sf-v3-schematic.svg';
const migrated='/images/raider-battlewagon-v4-schematic.svg';
const rect=([x,y,X,Y])=>[x*.75+60,y*.75+107.5,X*.75+60,Y*.75+107.5].map(n=>Math.round(n*1e6)/1e6);
function tracks(value){
 if(Array.isArray(value))return value.map(tracks);
 if(value&&typeof value==='object'){
  if(Array.isArray(value.rect))return {...value,rect:rect(value.rect)};
  return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,tracks(v)]));
 }
 return value;
}
export function withPreservedSheet(hull){
 if(hull?.id!==battlewagon||hull.scsImage!==original)return hull;
 return {...hull,scsImage:migrated,scs:{...hull.scs,
  systems:hull.scs.systems.map(s=>({...s,damageBoxes:s.damageBoxes.map(c=>({...c,rect:rect(c.rect)}))}))},
  ...(hull.smallCraftDamageTracks?{smallCraftDamageTracks:tracks(hull.smallCraftDamageTracks)}:{})};
}
