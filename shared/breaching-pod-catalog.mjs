// New purchases use only source-verified equipment. Legacy saved craft retain
// their own serialized stats, damage, IDs and Marine state.
const freezeProfile=p=>Object.freeze({...p,factions:Object.freeze([...p.factions]),defence:Object.freeze({...p.defence}),...(p.source?{source:Object.freeze({...p.source})}:{})});
export const CENTAURI_BREACHING_POD=freezeProfile({
 id:'centauri-breaching-pod',name:'Centauri Breaching Pod',factions:['Centauri Republic','Centauri'],
 cost:40,thrust:9,boxes:16,armour:2,defence:{forward:9,aft:9,port:8,starboard:8},
 initiativeBonus:9,offensiveBonus:0,turnFraction:1/3,turnDelayFraction:1/3,provisional:false,
 source:{publication:'Centauri Decurion Assault Cruiser SCS — Ships of the Fleet',revision:'Version 2: 2E/SF',year:2000,page:1,archiveMember:'Ships of the Fleet/centauri decurion assault cruiser.pdf',sha256:'ccb96841df9ea585abb4b17b8656792f772efd5579e8a34c46f581e71ed58a25',movement:'Second Edition Rules Compendium PDF p. 31 and Breaching Pods PDF p. 122'}
});
// Compatibility only: never offered by the purchasing lookup.
export const LEGACY_CENTAURI_POD=freezeProfile({
 id:'centauri-breaching-pod-test',name:'Centauri Breaching Pod (Provisional)',factions:['Centauri Republic','Centauri'],
 cost:40,thrust:6,boxes:10,armour:3,defence:{forward:10,aft:10,port:10,starboard:10},
 initiativeBonus:9,turnFraction:1/3,provisional:true
});
export const BREACHING_POD_PROFILES=Object.freeze([CENTAURI_BREACHING_POD]);
const normalise=faction=>typeof faction==='string'?faction.trim().toLowerCase():'';
const byFaction=new Map(),byId=new Map([[LEGACY_CENTAURI_POD.id,LEGACY_CENTAURI_POD]]);
for(const profile of BREACHING_POD_PROFILES){
 if(byId.has(profile.id))throw new Error('Duplicate breaching pod ID '+profile.id);
 byId.set(profile.id,profile);
 for(const faction of profile.factions){const key=normalise(faction);if(!key||byFaction.has(key))throw new Error('Duplicate or empty breaching pod faction '+faction);byFaction.set(key,profile);}
}
export const breachingPodProfileById=id=>byId.get(id)??null;
export const breachingPodProfileForFaction=faction=>byFaction.get(normalise(faction))??null;
