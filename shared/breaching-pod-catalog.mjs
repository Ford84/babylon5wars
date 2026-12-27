// New purchases use only source-verified equipment. Legacy saved craft retain
// their own serialized stats, damage, IDs and Marine state.
const freezeProfile=p=>Object.freeze({...p,factions:Object.freeze([...p.factions]),defence:Object.freeze({...p.defence}),...(p.source?{source:Object.freeze({...p.source})}:{}),...(p.thrustDamageThresholds?{thrustDamageThresholds:Object.freeze([...p.thrustDamageThresholds])}:{}),...(p.weapon?{weapon:Object.freeze({...p.weapon,gunIds:Object.freeze([...p.weapon.gunIds])})}:{})});
export const CENTAURI_BREACHING_POD=freezeProfile({
 id:'centauri-breaching-pod',name:'Centauri Breaching Pod',factions:['Centauri Republic','Centauri'],
 cost:40,thrust:9,boxes:16,armour:2,defence:{forward:9,aft:9,port:8,starboard:8},
 initiativeBonus:9,offensiveBonus:0,turnFraction:1/3,turnDelayFraction:1/3,provisional:false,thrustDamageThresholds:[3,6,9,12,15],
 source:{publication:'Centauri Decurion Assault Cruiser SCS — Ships of the Fleet',revision:'Version 2: 2E/SF',year:2000,page:1,archiveMember:'Ships of the Fleet/centauri decurion assault cruiser.pdf',sha256:'ccb96841df9ea585abb4b17b8656792f772efd5579e8a34c46f581e71ed58a25',movement:'Second Edition Rules Compendium PDF p. 31 and Breaching Pods PDF p. 122'}
});
// Compatibility only: never offered by the purchasing lookup.
export const LEGACY_CENTAURI_POD=freezeProfile({
 id:'centauri-breaching-pod-test',name:'Centauri Breaching Pod (Provisional)',factions:['Centauri Republic','Centauri'],
 cost:40,thrust:6,boxes:10,armour:3,defence:{forward:10,aft:10,port:10,starboard:10},
 initiativeBonus:9,turnFraction:1/3,provisional:true
});
// Atlas of Earth Alliance Wars (BW-104, 1999), printed pp. 9–10, two individual damage tracks per datacard.
export const NARN_BREACHING_POD=freezeProfile({
 id:'narn-breaching-pod',name:"Narn T'Rakh Breaching Pod",factions:['Narn Regime','Narn'],
 cost:40,thrust:5,boxes:19,armour:4,defence:{forward:9,aft:9,port:10,starboard:10},
 initiativeBonus:8,offensiveBonus:0,turnFraction:1/3,turnDelayFraction:1/3,provisional:false,
 source:{publication:'Atlas of Earth Alliance Wars (BW-104)',year:1999,page:10,pdfPage:11,revision:'Second Edition',classification:'official-aog'}
});
export const MINBARI_BREACHING_POD=freezeProfile({
 id:'minbari-breaching-pod',name:'Minbari Ronati Breaching Pod',factions:['Minbari','Minbari Federation'],
 cost:60,thrust:8,boxes:21,armour:4,defence:{forward:8,aft:8,port:8,starboard:8},
 initiativeBonus:10,offensiveBonus:0,turnFraction:1/3,turnDelayFraction:1/3,provisional:false,
 jammer:true,graviticDrive:true,noCombatPivot:true,thrustDamageThresholds:[8,16],
 source:{publication:'Atlas of Earth Alliance Wars (BW-104)',year:1999,page:9,pdfPage:10,revision:'Second Edition',classification:'official-aog'}
});
export const EARTH_BREACHING_POD=freezeProfile({
 id:'earth-breaching-pod',name:'Earth Lamprey Breaching Pod',factions:['Earth Alliance','EarthForce','EA'],
 cost:40,thrust:6,boxes:18,armour:3,defence:{forward:9,aft:9,port:9,starboard:9},
 initiativeBonus:9,offensiveBonus:0,turnFraction:1/3,turnDelayFraction:1/3,provisional:false,
 thrustDamageThresholds:[6,12],
 source:{publication:'Atlas of Earth Alliance Wars (BW-104)',year:1999,page:9,pdfPage:10,revision:'Second Edition',classification:'official-aog'}
});
// A single order (gun 1) represents both linked particle guns, not two independently aimed shots.
export const NARN_ARMED_BREACHING_POD=freezeProfile({
 ...NARN_BREACHING_POD,id:'narn-armed-breaching-pod',name:"Narn Armed T'Rakh Breaching Pod",cost:80,offensiveBonus:2,variantOf:NARN_BREACHING_POD.id,
 weapon:{id:'trakh-linked-particle-guns',name:'Linked Particle Guns',class:'Particle',damage:'1d6+5',rangePenaltyPerHex:-2,rechargeTurns:1,gunIds:[1],guns:2,linked:true}
});
// Original Raider Assault Sloop 2E/V4 and Drazi Sleekbird 2E/SF datacards.
export const RAIDER_MAKO_POD=freezeProfile({
 id:'raider-mako-breaching-pod',name:'Raider Mako Breaching Pod',factions:['Raiders','Raider'],
 cost:40,thrust:8,boxes:16,armour:1,defence:{forward:7,aft:7,port:8,starboard:8},
 initiativeBonus:10,offensiveBonus:0,turnFraction:1/3,turnDelayFraction:1/3,provisional:false,
 source:{publication:'Raider Assault Sloop SCS',revision:'Version 2: 2E/V4',page:1}
});
export const DRAZI_SHALLANA_POD=freezeProfile({
 id:'drazi-shallana-armed-breaching-pod',name:'Drazi Shallana Armed Breaching Pod',factions:['Drazi','Drazi Freehold'],
 cost:80,thrust:8,boxes:21,armour:2,defence:{forward:8,aft:8,port:10,starboard:10},
 initiativeBonus:10,offensiveBonus:4,turnFraction:1/3,turnDelayFraction:1/3,provisional:false,
 weapon:{id:'shallana-linked-particle-guns',name:'Linked Light Particle Guns',class:'Particle',damage:'1d6+2',rangePenaltyPerHex:-2,rechargeTurns:1,gunIds:[1],guns:2,linked:true},
 source:{publication:'Drazi Sleekbird Assault Cruiser SCS',revision:'Version 2: 2E/SF',page:1}
});
export const BREACHING_POD_PROFILES=Object.freeze([CENTAURI_BREACHING_POD,NARN_BREACHING_POD,MINBARI_BREACHING_POD,EARTH_BREACHING_POD,NARN_ARMED_BREACHING_POD,RAIDER_MAKO_POD,DRAZI_SHALLANA_POD]);
const normalise=faction=>typeof faction==='string'?faction.trim().toLowerCase():'';
const byFaction=new Map(),byId=new Map([[LEGACY_CENTAURI_POD.id,LEGACY_CENTAURI_POD]]);
for(const profile of BREACHING_POD_PROFILES){
 if(byId.has(profile.id))throw new Error('Duplicate breaching pod ID '+profile.id);
 byId.set(profile.id,profile);
 if(profile.variantOf)continue;
 for(const faction of profile.factions){const key=normalise(faction);if(!key||byFaction.has(key))throw new Error('Duplicate or empty breaching pod faction '+faction);byFaction.set(key,profile);}
}
export const breachingPodProfileById=id=>byId.get(id)??null;
export const breachingPodProfileForFaction=faction=>byFaction.get(normalise(faction))??null;

// Serialized base stats remain authoritative for legacy saves; new damage penalties
// are read from the reviewed craft identity rather than mutating its base thrust.
export function shuttleEffectiveThrust(craft,defaultThrust=4){
 const base=craft?.stats?.thrust??defaultThrust,profile=breachingPodProfileById(craft?.craftType);
 const thresholds=profile?.thrustDamageThresholds??[];
 const damage=craft?.damage??craft?.public_state?.damage?.shuttleDamage??0;
 return Math.max(0,base-thresholds.filter(n=>damage>=n).length);
}
export const podGraviticDrive=craft=>breachingPodProfileById(craft?.craftType)?.graviticDrive===true;
export const podCannotCombatPivot=craft=>breachingPodProfileById(craft?.craftType)?.noCombatPivot===true;

export const armedPodProfileForFaction=faction=>breachingPodProfileForFaction(faction)===NARN_BREACHING_POD?NARN_ARMED_BREACHING_POD:null;
export const isArmedBreachingPod=craft=>!!breachingPodProfileById(craft?.craftType)?.weapon;
