// Test-side independent observer. No game rules helpers are imported here.
import assert from 'node:assert/strict';
const sum=o=>Object.values(o??{}).reduce((a,b)=>a+b,0);
const trial=s=>s.private_state?.trial;
const nonnegative=n=>Number.isSafeInteger(n)&&n>=0;
const vector=[[1,-1],[1,0],[0,1],[-1,1],[-1,0],[0,-1]];
const ship=(s,id)=>s.ships.find(x=>x.id===id);
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const hexRange=(a,b)=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r));
const phases=['power','initiative','ballistic_launch','ew_commit','ew_disruption','jump_formation','movement','weapon_movement','combat_pivot','boarding_approach','close_combat_ew','fighter_orders','fighter_aspect','fighter_attack_result','fighter_ship_damage','fighter_damage','fire_commit','fire_resolution','marine_attack','critical_resolution','vortex_closure','hangar','link_unlink','adjust'];

export function auditTransition({before,after,actor,command,dice=[],views=[],sourceHulls={}}){
 const checks=[],unverified=new Set();
 const check=(rule,actual,expected)=>{assert.deepEqual(actual,expected,rule+'; '+actor+' '+command.type+' turn '+before.turn);checks.push(rule);};
 const ok=(rule,condition)=>check(rule,!!condition,true);
 // The dispatcher returns a new state, journal entries are command-local.
 ok('turn advances at most once',after.turn===before.turn||after.turn===before.turn+1);
 ok('known resulting phase',phases.includes(after.phase));
 ok('finished battle cannot reactivate',before.status!=='finished'||after.status==='finished');
 ok('unique ship identity',new Set(after.ships.map(x=>x.id)).size===after.ships.length);
 for(const d of dice)ok('legal injected die',Number.isInteger(d.value)&&d.value>=1&&d.value<=d.sides);
 for(const s of after.ships){
  const old=ship(before,s.id),t=trial(s),prev=trial(old??{});
  ok('ship has valid coordinates',Number.isInteger(s.q)&&Number.isInteger(s.r)&&Number.isInteger(s.facing)&&s.facing>=0&&s.facing<6&&Number.isInteger(s.speed));
  if(!old){unverified.add('new unit creation/ownership');continue;}
  check('ship identity persists',t.libraryId,prev.libraryId);
  if(s.owner_id!==old.owner_id)unverified.add('boarding ownership transfer');
  // PDF 11–12: ordinary spare power is consumed only once by recorded purchases.
  const p=t.powerAllocation;
  if(p?.turn===after.turn&&!p.reactorShutdown&&[p.availablePower,p.unusedPower,p.thrustPower,p.ewPower].every(finite)){
   const special=(p.advancedPower?.sustained??0)+(p.advancedPower?.tractor??0);
   check('power expenditure conservation',p.unusedPower,p.availablePower-p.thrustPower-p.ewPower-special);
   ok('nonnegative available unused power',p.unusedPower>=0);
  }
  if(p?.turn===after.turn&&p.reactorShutdown)ok('shutdown does not purchase thrust or EW',(p.purchasedThrust??0)===0&&(p.extraEW??0)===0);
  // PDF 15–17: offensive, defensive, ELINT and CCEW share the one allocated pool.
  const e=t.ewAllocation;
  if(e?.turn===after.turn&&nonnegative(e.available)&&nonnegative(e.unallocated)){
   const n=e.defensive+sum(e.offensive)+sum(e.elint?.defensive)+sum(e.elint?.disruption)+(e.elint?.blanket??0)+(e.closeCombatReserve??0);
   ok('EW points nonnegative',[e.defensive,e.unallocated,...Object.values(e.offensive??{})].every(nonnegative));
   check('EW conservation',n+e.unallocated,e.available);
  }
  const m=t.movement?.state;
  if(m&&t.movement.turn===after.turn){
   ok('remaining movement bounded',nonnegative(m.remaining)&&nonnegative(m.moved)&&m.remaining<=Math.abs(m.speed));
   ok('thrust spent nonnegative',nonnegative(t.movement.engineThrustSpent));
   // A system can be overthrusted by the game rules; never cap its ledger at
   // the ordinary printed rating. Engine budget and system damage are distinct.
   for(const l of Object.values(t.movement.thrusterLedger??{}))ok('thruster ledger uses integers',nonnegative(l.used)&&nonnegative(l.rating));
  }
  const source=sourceHulls[t.libraryId];
  const tracks=t.condition?.damage?.tracks??{};
  for(const [id,track] of Object.entries(tracks)){
   ok('damage boxes integral and nonnegative',nonnegative(track.marked));
   if(source?.systems?.[id])ok('source printed damage box maximum',track.marked<=source.systems[id].boxes);
   else unverified.add('source capacity '+t.libraryId+':'+id);
  }
  for(const guns of Object.values(t.weaponReadiness??{}))for(const h of Object.values(guns)){
   ok('gun cannot have fired in the future',Number.isInteger(h.lastFiredTurn)&&h.lastFiredTurn<=after.turn);
   ok('activation history not in future',Number.isInteger(h.lastActivatedTurn)&&h.lastActivatedTurn<=after.turn);
  }
 }
 for(const [viewer,view] of views){
  for(const s of view.ships??[])if(s.owner_id!==viewer){
   ok('opponent private state never exposed',s.private_state===undefined);
   if(after.phase==='ew_commit')ok('EW remains secret until simultaneous barrier',s.public_state.ew===undefined);
  }
  if(after.phase==='fire_commit')ok('opponent firing orders secret',(view.declarations??[]).every(d=>d.playerId===viewer));
 }
 if(command.type==='move'&&command.action?.type==='advance'){
  const moves=(after.journal??[]).filter(x=>x.type==='ship_moved');
  for(const e of moves){
   const a=ship(before,e.shipId),b=ship(after,e.shipId),m=trial(a)?.movement?.state;
   if(!a||!b||!m||a.withdrawn||b.withdrawn||before.mapEnvironment==='hyperspace'||before.tractorLinks?.length||before.grapplePending){unverified.add('special movement transition');continue;}
   const heading=((m.motionFacing??a.facing)+(a.speed<0?3:0))%6,[dq,dr]=vector[heading],n=command.action.hexes;
   check('inertial movement from independent axial vectors',[b.q,b.r],[a.q+n*dq,a.r+n*dr]);
   check('advance cannot change speed',b.speed,a.speed);
   if(trial(b).movement?.turn===before.turn)check('advance consumes exact movement',trial(b).movement.state.remaining,m.remaining-n);
  }
 }
 for(const e of after.journal??[]){
  if(e.type==='initiative_rolled'){
   const a=ship(before,e.shipId);
   ok('initiative roll legal',e.roll>=1&&e.roll<=20);
   check('initiative arithmetic',e.total,e.roll+e.printedBonus+sum(e.modifiers));
   if(a)check('speed penalty from independent rule',e.modifiers.slowness,-2*Math.max(0,5-Math.abs(a.speed)));
   if(a&&sourceHulls[trial(a).libraryId]?.initiativeBonus!==undefined&&!e.bonusBreakdown?.length)unverified.add('printed bonus and crew/fleet adjustments');
  }else if(e.type==='initiative_order'){
   const totals=e.shipIds.map(id=>trial(ship(after,id)??{})?.initiative?.total);
   if(totals.every(finite))ok('lower initiative moves first',totals.every((n,i)=>i===0||totals[i-1]<=n));
  }else if(e.type==='weapons_fired'||e.type==='damage_resolved'){
   for(const attack of e.attacks??[]){
    if(!attack.breakdown||attack.automaticHit||attack.collateralFor){unverified.add('special attack resolution');continue;}
    const b=attack.breakdown,a=ship(before,attack.shipId),z=ship(before,attack.targetId);
    if(a&&z)check('distance from authoritative hexes',b.distance,hexRange(a,z));
    if([b.baseDefence,b.fireControl,b.rangePenalty,b.offensiveEW,b.defensiveEW].every(finite)){
     const target=b.baseDefence+b.fireControl+b.rangePenalty+b.offensiveEW+b.defensiveEW+(b.havocBonus??0)+(b.stealthModifier??0)+(b.fighterJinking??0)+(b.extra??0)+(b.elintOffensive??0)-(b.elintDefensive??0)+(b.modeModifier??0)+(b.shieldModifier??0);
     check('to-hit modifier arithmetic',b.total,target);
     check('interception included in threshold',attack.targetNumber,target+(attack.intercept?.total??0));
     if(Number.isInteger(attack.roll))check('hit judged by d20 threshold',attack.hit,attack.roll<=attack.targetNumber);
    }
    if(a&&z&&b.distance!==undefined&&!b.jammer&&!b.antimatterRangeExtra){
     const h=sourceHulls[trial(a)?.libraryId],w=h?.weapons?.[attack.mountId];
     if(w&&b.rangeStepPenalty===(w.rangePenaltyPerHex*(b.lockedOn?1:2))){
      const penalty=Math.ceil(hexRange(a,z)/w.rangeHexesPerStep)*w.rangePenaltyPerHex*(b.lockedOn?1:2);
      check('rounded range penalty from independent card',b.rangePenalty||0,penalty||0);
     }else unverified.add('source weapon/range critical modifiers');
    }
   }
   for(const o of e.outcomes??[])for(const x of o.trace??[]){
    if(!finite(x.damageIn)||!finite(x.marked)||!finite(x.damageOut)||!finite(x.effectiveArmour))continue;
    const penetrating=Math.max(0,x.damageIn-x.effectiveArmour-(x.adaptiveArmour??0));
    ok('damage cannot exceed post-armour damage',x.marked>=0&&x.damageOut>=0&&x.marked+x.damageOut<=penetrating);
    if(x.armourMode==='half')check('plasma halves armour rounding down',x.effectiveArmour,Math.floor(x.currentArmour/2));
    if(x.armourMode==='ignore'||x.armourMode==='already-paid')check('armour bypass',x.effectiveArmour,0);
    if(x.armourMode==='normal'&&x.damageOut>0)check('overkill conservation',x.marked+x.damageOut,penetrating);
   }
  }else if(!['power_committed','ew_committed','ew_automatic','fire_committed','fire_revealed','ship_moved','movement_automatic','defence_automatic','critical_checks','combat_dice'].includes(e.type)){
   unverified.add('event '+e.type);
  }
 }
 return {checks,unverified:[...unverified],complete:false};
}
