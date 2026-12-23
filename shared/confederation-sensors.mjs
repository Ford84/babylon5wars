// Opt-in Phase 9 §16 sensor provenance. Printed pod values are required.
export function elintPodCapacity(hull,trial,{destroyedSystems=[],deactivated=[]}={}){
 const cfg=hull?.confederationSensors;
 if(cfg?.verified!==true||!cfg.elintPodId)return 0;
 const pod=hull.scs?.systems.find(s=>s.id===cfg.elintPodId&&s.kind==='elint-sensor-pod');
 if(!pod||pod.verified!==true||!Number.isSafeInteger(pod.iconValue)||pod.iconValue<1)throw new RangeError('Unverified ELINT pod');
 if(destroyedSystems.includes(pod.id)||deactivated.includes(pod.id)||trial?.condition?.effects?.elintPods?.[pod.id]?.disabled)return 0;
 return pod.iconValue;
}
// Only fleet support may consume pod capacity. All other allocations must
// fit within ordinary sensors and purchased ordinary EW.
export function validateElintSensorSpend({ordinary,pod,personal,support}){
 for(const n of [ordinary,pod,personal,support])if(!Number.isSafeInteger(n)||n<0)throw new RangeError('Invalid sensor allocation');
 if(personal>ordinary||personal+support>ordinary+pod)throw new RangeError('ELINT pod capacity is restricted to scout support');
}
