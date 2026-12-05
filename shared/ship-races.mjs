export const SHIP_RACES=Object.freeze([
 Object.freeze({id:'centauri',label:'Centauri',faction:'Centauri Republic'}),
 Object.freeze({id:'minbari',label:'Minbari',faction:'Minbari'}),
 Object.freeze({id:'civilian',label:'Civilian',faction:'Civilian'})
]);
export function shipRaceId(record){
 const faction=record?.faction;
 return SHIP_RACES.find(r=>r.faction===faction||r.label===faction)?.id??null;
}
// Presentation only: do not reorder the authoritative catalogue or battle units.
const displayName=record=>record.name??record.label??record.id??'';
export function shipsForRace(records,raceId){
 return records.filter(record=>shipRaceId(record)===raceId).sort((a,b)=>displayName(a).localeCompare(displayName(b),'en',{sensitivity:'base',numeric:true})||String(a.id??'').localeCompare(String(b.id??''),'en'));
}
