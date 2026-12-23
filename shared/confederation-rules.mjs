// Explicit opt-in for reviewed Confederation exceptions. Other races retain
// their inherited rules and incomplete hulls remain unregistered.
export const hasConfederationRules=hull=>hull?.confederationRules?.verified===true;
// A reviewed hybrid has both field types but remains one conventional shield.
export const isConfederationHybridShield=(hull,system)=>hasConfederationRules(hull)&&system?.kind==='shield'&&system.shieldType==='confederation-em-gravitic';
export const isFighterAttack=kind=>kind==='fighter'||kind==='fighter-flight';
