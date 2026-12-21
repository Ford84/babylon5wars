// Phase 9 §8. Only reviewed fighter cards may offer voluntary shield orders.
// Armour on the card is the shield-active value; defence is the normal value.
export function fighterShieldConfig(data){
 const c=data?.fighterShield;
 if(!c||c.verified!==true)return null;
 if(!Number.isSafeInteger(c.armourDelta)||c.armourDelta<0||!Number.isSafeInteger(c.thrustBonus)||c.thrustBonus<0||
    !c.activeDefence||!['forward','aft','port','starboard'].every(k=>Number.isSafeInteger(c.activeDefence[k])&&Number.isSafeInteger(data.defence?.[k])&&Number.isSafeInteger(data.armour?.[k])&&data.armour[k]>=c.armourDelta))
  throw new RangeError('Incomplete fighter shield specification');
 return c;
}
export function fighterShieldState(f,data){
 const config=fighterShieldConfig(data);
 if(!config||f?.flightType!==data.id)return {configured:false,active:false,voluntaryOff:false};
 const forced=f.flightCriticals?.specialLost===true||f.fighterShieldDisabled===true;
 const voluntaryOff=!forced&&f.fighterShieldOrder?.active===false;
 return {configured:true,active:!forced&&!voluntaryOff,voluntaryOff,forced,config};
}
export function fighterShieldDefence(f,data){
 const s=fighterShieldState(f,data);
 return s.configured&&s.active?s.config.activeDefence:data.defence;
}
export function fighterShieldArmour(f,data,direction){
 const s=fighterShieldState(f,data);
 return Math.max(0,data.armour[direction]-(s.configured&&!s.active?s.config.armourDelta:0));
}
export function fighterShieldThrust(f,data){
 const s=fighterShieldState(f,data);
 return s.voluntaryOff?s.config.thrustBonus:0;
}
// Orders are uniform across the flight and can be committed only once per turn.
export function commitFighterShieldOrders(flights,owner,turn,orders,getData){
 if(!Number.isSafeInteger(turn)||turn<1||!orders||typeof orders!=='object'||Array.isArray(orders))throw new RangeError('Invalid fighter shield orders');
 const changes=[];
 for(const [id,active] of Object.entries(orders)){
  const f=flights.find(x=>x.id===id&&x.owner_id===owner);
  if(!f||!['deployed','aboard'].includes(f.status)||typeof active!=='boolean'||f.fighterShieldOrder?.turn===turn)throw new RangeError('Fighter shield order unavailable');
  const data=getData(f.flightType),state=fighterShieldState(f,data);
  if(!state.configured||state.forced||!f.fighters?.some(x=>!x.destroyed&&!x.droppedOut&&x.damage<data.structureBoxes))throw new RangeError('Fighter shielding unavailable');
  changes.push([f,{turn,active}]);
 }
 for(const [f,order] of changes)f.fighterShieldOrder=order;
}
