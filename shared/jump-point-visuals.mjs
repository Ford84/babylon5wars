// Presentation clock only. The server owns formation, activation and closure.
export const JUMP_POINT_VISUAL=Object.freeze({formMs:1800,closeMs:1200,texture:'/images/effects/gold-jump-vortex-v1.jpg'});
// Explicit arrival/entry roles retain their colour; player-created points use the authoritative destination.
// Generated ordinary mouths carry an entry role for access rules, not colour.
// Explicit reverse/linked/arrival roles remain authoritative for presentation.
export const jumpPointColour=point=>((point.generatorEnvironment&&!point.reverse&&!point.linkedProjection&&!point.visualOnly&&point.vortexRole==='entry')||!point.vortexRole?point.destinationEnvironment==='normal-space'?'exit':'entry':point.vortexRole)==='exit'?'blue':'gold';
export const ARRIVAL_VORTEX_MS=5400;
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export class JumpPointVisual {
 constructor(point,now=0){this.status=point.status;this.startedAt=now;this.arrivalComplete=point.arrivalComplete===true;this.initiallyOpen=point.status==='open'&&!this.arrivalComplete;this.closedAt=null;this.closeScale=1;}
 sync(point,now){
  if(point.status==='closed'){this.close(now);return;}
  // A stale refresh cannot resurrect a closing/removed point or replay formation.
  if(this.closedAt===null&&!(this.status==='open'&&point.status==='forming'))this.status=point.status;
 }
 close(now){if(this.closedAt!==null)return;this.closeScale=this.sample(now).scale;this.closedAt=now;}
 sample(now,reducedMotion=false){
  const elapsed=Math.max(0,now-this.startedAt),arrivalClose=this.arrivalComplete?this.startedAt+ARRIVAL_VORTEX_MS-JUMP_POINT_VISUAL.closeMs:null,closedAt=this.closedAt??(arrivalClose!==null&&now>=arrivalClose?arrivalClose:null),t=closedAt===null?0:Math.max(0,(now-closedAt)/JUMP_POINT_VISUAL.closeMs);
  const scale=closedAt!==null?this.closeScale*(1-ease(t)):this.initiallyOpen||reducedMotion?1:ease(elapsed/JUMP_POINT_VISUAL.formMs);
  return {scale:Math.max(.001,scale),opacity:(this.status==='forming'?.65:1)*(1-Math.min(1,t)),time:reducedMotion?0:elapsed/1000,ignition:!reducedMotion&&!this.initiallyOpen&&this.closedAt===null?Math.exp(-Math.pow((elapsed-250)/180,2)):0,closing:closedAt!==null,finished:closedAt!==null&&t>=1};
 }
}
