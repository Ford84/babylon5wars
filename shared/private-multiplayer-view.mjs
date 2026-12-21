import {mapMotionPresentation} from './map-motion-presentation.mjs';
import {cssResearchView,cssResearchInteractive} from './chameleon-interactive-research.mjs';
import {PLAY_PHASES} from './battle-phase-data.mjs';
import {hullProfile} from './hull-registry.mjs';
import {movementHeading} from './movement-rules.mjs';
// Adapt only the explicitly reviewed private command coordinator to the
// ordinary multiplayer display contract. Never build the ordinary raw view
// and then try to strip its confidential fields. No release or start flag.
export function privateMultiplayerView(s,viewerId){
 if(!cssResearchInteractive(s))throw new RangeError('Private battle capability unavailable');
 const v=cssResearchView(s,viewerId);
 const {researchDefence,interactive,phase,...visible}=v;
 const ships=v.ships.map(u=>{
  const hull=hullProfile(u.public_state.libraryId),actual=s.ships.find(x=>x.id===u.id);
  const travelFacing=u.speed===0?null:movementHeading({facing:u.facing,speed:u.speed,motionFacing:actual.private_state.trial.movement?.state?.motionFacing});
  const motion=mapMotionPresentation(actual.private_state.trial.movement?.state,{turn:s.turn,own:u.owner_id===viewerId,phase:s.phase});
  return {...u,public_state:{...u.public_state,combatPoints:hull.combatPoints,travelFacing,mapMotion:motion.visual,...(motion.guide?{movementGuide:motion.guide}:{})}};
 });
 return {...visible,ships,phase:PLAY_PHASES.find(p=>p.id===phase),phases:PLAY_PHASES,
  automated:true,operations:!!s.operations,privateDefence:researchDefence,required:v.needsAction?[viewerId]:[],
  pending:[],declarations:[],defences:[],winner:s.status==='finished'?s.winner:null};
}
