export const TFS_FIGHTER_SHEETS=Object.freeze({
 'raider-delta-v-v2-2e-rpp':7,
 'raider-double-v-v1-2e-rpp':10,
 'drazi-star-snake-v2-2e-sf':8,
 'gaim-koist-v2-2e-sf':11
});
export function tfsFighterSheetMarkers(cells,flights,type){
 const capacity=TFS_FIGHTER_SHEETS[type];
 if(!capacity||!Array.isArray(cells))return [];
 const counters=new Map();
 return cells.flatMap(c=>{
  const flight=flights[c.flight-1];
  if(flight?.flightType!==type)return [];
  const fighter=flight.fighters?.find(f=>f.slot===c.fighter);
  if(!fighter)return [];
  const key=c.flight+':'+c.fighter;
  const damage=Number.isSafeInteger(fighter.damage)?Math.max(0,Math.min(capacity,fighter.damage)):0;
  let index=0,marked=false;
  if(c.kind==='structure'){
   index=counters.get(key)||0;counters.set(key,index+1);
   marked=fighter.destroyed===true||index<damage;
  }else if(c.kind==='destroyed')marked=fighter.destroyed===true||damage===capacity;
  else if(c.kind==='droppedOut')marked=fighter.droppedOut===true;
  else return [];
  return [{...c,index,marked}];
 });
}
