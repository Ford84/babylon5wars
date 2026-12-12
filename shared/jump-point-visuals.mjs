// Presentation clock only. The server owns formation, activation and closure.
export const JUMP_POINT_VISUAL=Object.freeze({formMs:1800,closeMs:1200,texture:'/images/effects/gold-jump-vortex-v1.jpg'});
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export class JumpPointVisual {
 constructor(point,now=0){this.status=point.status;this.startedAt=now;this.initiallyOpen=point.status==='open';this.closedAt=null;this.closeScale=1;}
 sync(point,now){
  if(point.status==='closed'){this.close(now);return;}
  // A stale refresh cannot resurrect a closing/removed point or replay formation.
  if(this.closedAt===null&&!(this.status==='open'&&point.status==='forming'))this.status=point.status;
 }
 close(now){if(this.closedAt!==null)return;this.closeScale=this.sample(now).scale;this.closedAt=now;}
 sample(now,reducedMotion=false){
  const elapsed=Math.max(0,now-this.startedAt),t=this.closedAt===null?0:Math.max(0,(now-this.closedAt)/JUMP_POINT_VISUAL.closeMs);
  const scale=this.closedAt!==null?this.closeScale*(1-ease(t)):this.initiallyOpen||reducedMotion?1:ease(elapsed/JUMP_POINT_VISUAL.formMs);
  return {scale:Math.max(.001,scale),opacity:(this.status==='forming'?.65:1)*(1-Math.min(1,t)),time:reducedMotion?0:elapsed/1000,ignition:!reducedMotion&&!this.initiallyOpen&&this.closedAt===null?Math.exp(-Math.pow((elapsed-250)/180,2)):0,finished:this.closedAt!==null&&t>=1};
 }
}
