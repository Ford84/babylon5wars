// Explicit opt-in for reviewed Confederation exceptions. Other races retain
// their inherited rules and incomplete hulls remain unregistered.
export const hasConfederationRules=hull=>hull?.confederationRules?.verified===true;
export const isFighterAttack=kind=>kind==='fighter'||kind==='fighter-flight';
