export function createRenderFrequencyAudit(clock=()=>performance.now()){
 let start=clock(),counts={},draws=0,blocked=0,coalesced=0,cpuMs=0,nearDuplicate=0,lastDraw=-Infinity,latest=null,peak=0,profile=null;
 return {configure(value){profile=value;start=clock();counts={};draws=blocked=coalesced=cpuMs=nearDuplicate=0;lastDraw=-Infinity;},request(reason='other'){counts[reason]=(counts[reason]??0)+1;},blocked(){blocked++;},coalesced(){coalesced++;},draw(duration){const now=clock();if(now-lastDraw<4)nearDuplicate++;lastDraw=now;draws++;cpuMs+=duration;},snapshot(){const now=clock(),elapsed=now-start;if(elapsed>=1000){const rate=draws*1000/elapsed;peak=Math.max(peak,rate);latest={profile,windowMs:elapsed,requests:{...counts},draws,blocked,coalesced,drawsPerSecond:rate,nearDuplicate,cpuMs,peak};start=now;counts={};draws=blocked=coalesced=cpuMs=nearDuplicate=0;}return latest;},};
}
export const renderFrequencyAudit=createRenderFrequencyAudit();
