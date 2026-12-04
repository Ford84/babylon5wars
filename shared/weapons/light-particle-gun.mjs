// Authoritative weapon data, migrated without changing values.
const record={id:'light-particle-gun',name:'Light Particle Gun',interceptable:true,damage:'1d6+2',rangePenaltyPerHex:-2,fireControl:null,rateOfFire:'once per turn'};
export default record;
export const behaviours=[];
export const modeOverrides={};

// Armed shuttles use the same gun with their own installation and legacy shape.
export function shuttleWeapon(gunIds,{provisional=false}={}){return {id:record.id,name:record.name+(provisional?' (Provisional)':''),class:'Particle',damage:record.damage,rangePenaltyPerHex:record.rangePenaltyPerHex,rechargeTurns:1,gunIds};}
