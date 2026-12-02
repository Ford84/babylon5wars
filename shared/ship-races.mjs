export const SHIP_RACES=Object.freeze([
 Object.freeze({id:'centauri',label:'Centauri',faction:'Centauri Republic'}),
 Object.freeze({id:'minbari',label:'Minbari',faction:'Minbari'})
]);
export function shipRaceId(record){
 const faction=record?.faction;
 return SHIP_RACES.find(r=>r.faction===faction||r.label===faction)?.id??null;
}
export function shipsForRace(records,raceId){return records.filter(record=>shipRaceId(record)===raceId);}
