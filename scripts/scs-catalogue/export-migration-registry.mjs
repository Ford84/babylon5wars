// Read the same registered hull data used by the game. No files are changed.
import {HULL_PROFILES,hullSystems} from '../../shared/hull-registry.mjs';

const hulls={};
for(const hull of HULL_PROFILES){
 const systems=hullSystems(hull.id);
 hulls[hull.id]={
  source:hull.source??null,
  systems:systems.map(s=>({
   id:s.id,kind:s.kind??null,section:s.section??null,armour:s.armour??null,
   boxes:s.boxes??null,damageBoxes:s.damageBoxes??null,
   facing:s.facing??null,orientation:s.orientation??null
  })),
  weaponMounts:(hull.weaponMounts??[]).map(m=>({
   id:m.id,weaponId:m.weaponId??null,mountNumber:m.mountNumber??null,
   section:m.section??null,armour:m.armour??null,damageBoxes:m.damageBoxes??null,
   facing:m.facing??null,orientation:m.orientation??null,arc:m.arc??null
  }))
 };
}
process.stdout.write(JSON.stringify({version:1,hulls}));
