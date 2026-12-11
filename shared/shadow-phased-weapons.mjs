// Compendium PDF pp85–86. No faction-wide bypass: weapon and defending technology are both required.
export const isPhasingPulse=w=>['heavy-phasing-pulse-cannon','medium-phasing-pulse-cannon','light-phasing-pulse-cannon'].includes(typeof w==='string'?w:w?.id);

export const isMultiphasedCutter=w=>(typeof w==='string'?w:w?.id)==='multiphased-cutter';

export function phasingBypassesField(weapon,kind,firstOne=false){
 return isPhasingPulse(weapon)&&firstOne===false&&['gravitic','non-electromagnetic','energy-web','particle-impeder','plasma-web'].includes(kind);
}

export function shieldFieldKind(hull,id){
 const systems=hull?.scs?.systems??[],s=systems.find(x=>x.id===id);
 if(id==='fighter-em-shield')return 'electromagnetic';
 if(s?.shieldTechnology==='electromagnetic'||s?.shieldTechnology==='em')return 'electromagnetic';
 if(s?.shieldTechnology==='non-electromagnetic'||s?.shieldTechnology==='gravitic')return s.shieldTechnology;
 if(s&&['shield','shield-projector'].includes(s.kind)&&systems.some(x=>x.kind==='shield-generator'))return 'gravitic';
 return 'unknown';
}

export function eligiblePhasingShields(weapon,hull,shields,firstOne=false){
 return shields.filter(s=>!phasingBypassesField(weapon,shieldFieldKind(hull,s.id),firstOne));
}

export function sharedShotCount(card){return isMultiphasedCutter(card)?3:card?.behaviour?.independentGuns??1;}
