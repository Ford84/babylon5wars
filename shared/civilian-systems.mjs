// Civilian craft and passenger cargo tracks. No passenger headcounts are inferred.
// B5W 2E Cargo Holds and Hangar Bay Operations; liner SCS Version 1: 2E/RPP.
export const isLifeboat=x=>x?.craftType==='lifeboat';
export const isPassengerTrack=s=>['passengers','quarters'].includes(s?.kind);
export function passengerHitCandidates(systems,token){
 const suffixes={passengers_forward:['a','b'],passengers_aft:['c','d'],passengers:['a','b','c','d']}[token];
 if(!suffixes)return [];
 return systems.filter(s=>isPassengerTrack(s)&&suffixes.some(k=>s.id==='passengers_'+k)).map(s=>s.id);
}
export function passengerCompartmentState(system,marked=0){
 if(!isPassengerTrack(system)||!Number.isInteger(system.boxes)||system.boxes<1||!Number.isInteger(marked)||marked<0||marked>system.boxes)throw new RangeError('Invalid passenger compartment');
 return {id:system.id,boxes:system.boxes,marked,intact:system.boxes-marked,lossFraction:marked/system.boxes,transferRate:system.transferRate??0};
}
export function lifeboatStats(hull){
 const h=hull?.hangar;
 const count=h?.lifeboats??0;
 if(!Number.isInteger(count)||count<0)throw new RangeError('Invalid lifeboat capacity');
 if(!count)return null;
 if(![h.lifeboatThrust,h.lifeboatDamageBoxes].every(n=>Number.isInteger(n)&&n>0)||!Number.isInteger(h.lifeboatArmour)||h.lifeboatArmour<0||!Array.isArray(h.lifeboatDefence)||h.lifeboatDefence.length!==2||h.lifeboatDefence.some(n=>!Number.isInteger(n)||n<1))throw new RangeError('Invalid lifeboat SCS');
 return {id:'lifeboat',thrust:h.lifeboatThrust,boxes:h.lifeboatDamageBoxes,armour:h.lifeboatArmour,defence:{forward:h.lifeboatDefence[0],aft:h.lifeboatDefence[0],port:h.lifeboatDefence[1],starboard:h.lifeboatDefence[1]},initiativeBonus:9,turnFraction:1/3};
}
export function carrierLifeboats(ship,hull){
 const stats=lifeboatStats(hull);if(!stats)return [];
 return Array.from({length:hull.hangar.lifeboats},(_,i)=>({id:ship.id+'-lifeboat-'+(i+1),slot:i+1,kind:'shuttle',craftType:'lifeboat',owner_id:ship.owner_id,carrierId:ship.id,label:ship.label+' · Lifeboat '+(i+1),stats:{...stats,defence:{...stats.defence}},status:'aboard',damage:0,q:ship.q,r:ship.r,facing:ship.facing,motionFacing:ship.facing,speed:0}));
}

// Marks only the eight original craft, even if a different carrier recovers a foreign boat.
export function lifeboatTrackMarkers(hull,carrierId,craft=[]){return (hull?.scs?.lifeboatTracks??[]).flatMap((track,i)=>{const x=craft.find(c=>isLifeboat(c)&&c.id===carrierId+'-lifeboat-'+(i+1));const damage=x?.status==='destroyed'?track.boxes:x?.public_state?.damage?.shuttleDamage??x?.damage??0;return track.damageBoxes.slice(0,Math.max(0,Math.min(track.boxes,damage))).map(b=>({...b,slot:i+1}));});}
