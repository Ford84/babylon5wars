// Read placement evidence from the same registered hull used by the game.
export function placementRecord(hull,systems,systemId){
 const system=systems.find(s=>s.id===systemId);
 const mount=hull?.weaponMounts?.find(m=>m.id===systemId);
 if(!system||system.kind!=='weapon'||!mount)throw new Error('No matching weapon system: '+systemId);
 const a=mount.arc;
 return {section:system.section??mount.section??null,
  arc:a&&(a.verified===true||mount.firingArcVerified===true)?
   {start:a.start,end:a.end,coverageDegrees:a.coverageDegrees}:null,
  source:hull.source??null};
}
