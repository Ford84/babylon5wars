import modelImports from './model-imports.json' with {type:'json'};
const baseRaces=[
 Object.freeze({id:'centauri',label:'Centauri',faction:'Centauri Republic'}),
 Object.freeze({id:'minbari',label:'Minbari',faction:'Minbari'}),
 Object.freeze({id:'narn',label:'Narn',faction:'Narn Regime'}),
 Object.freeze({id:'earth-alliance',label:'Earth Alliance',faction:'Earth Alliance'}),
 Object.freeze({id:'vorlon',label:'Vorlon',faction:'Vorlon Empire'}),
 Object.freeze({id:'civilian',label:'Civilian',faction:'Civilian'})
];
const extraRaces=new Map();
for(const m of modelImports.models)if(!baseRaces.some(r=>r.faction===m.faction||r.label===m.faction)){
 const id=m.faction.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 if(id&&!baseRaces.some(r=>r.id===id)&&!extraRaces.has(id))extraRaces.set(id,Object.freeze({id,label:m.faction,faction:m.faction}));
}
export const SHIP_RACES=Object.freeze([...baseRaces,...extraRaces.values()]);
export function shipRaceId(record){
 const faction=record?.faction;
 return SHIP_RACES.find(r=>r.faction===faction||r.label===faction)?.id??null;
}
// Presentation only: do not reorder the authoritative catalogue or battle units.
export const shipDisplayName=name=>typeof name==='string'?name.replace(/^(?:Centauri|EA)\s+/i,'').replace(/\s*\(Minbari Service\)\s*$/i,'').trimEnd():name;
const displayName=record=>shipDisplayName(record.name??record.label??record.id??'');
export function shipsForRace(records,raceId){
 return records.filter(record=>shipRaceId(record)===raceId).sort((a,b)=>displayName(a).localeCompare(displayName(b),'en',{sensitivity:'base',numeric:true})||String(a.id??'').localeCompare(String(b.id??''),'en'));
}
