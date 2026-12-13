export const OUTPOST=Object.freeze({
  "name": "Shadow Regeneration Outpost",
  "class": "enormous",
  "serviceLabel": "Ancient",
  "printedPointValue": "N/A",
  "combatPoints": null,
  "scenarioOnly": true,
  "initiativeBonus": 2,
  "rammingFactor": 250,
  "defence": {
    "forward": 21,
    "aft": 21,
    "port": 21,
    "starboard": 21
  },
  "pivotCost": 5,
  "turnCost": null,
  "turnDelay": null,
  "accelerationCost": null,
  "rollCost": null,
  "jumpDelay": null,
  "engineEfficiency": null,
  "extraPower": 0,
  "primaryChart": [
    [
      1,
      6,
      "structure"
    ],
    [
      7,
      9,
      "energy_diffuser"
    ],
    [
      10,
      10,
      "bio_thruster"
    ],
    [
      11,
      12,
      "self_repair"
    ],
    [
      13,
      14,
      "slicer"
    ],
    [
      15,
      16,
      "hangar"
    ],
    [
      17,
      17,
      "sensors"
    ],
    [
      18,
      18,
      "reactor"
    ],
    [
      19,
      20,
      "primary"
    ]
  ],
  "pilotReroll": [
    19,
    20
  ],
  "weapon": {
    "id": "molecular-slicer-beam",
    "mounts": 4
  },
  "bioThrusters": [
    5,
    5,
    5,
    5
  ],
  "selfRepairRates": [
    8,
    8
  ],
  "sensorRatings": [
    14,
    14
  ],
  "hangar": {
    "bays": 4,
    "fightersPerBay": 6,
    "totalFighters": 24,
    "shuttles": 0
  },
  "diffuserRatings": [
    20,
    20,
    20,
    20
  ],
  "structureMegaboxCount": 7,
  "structureMegaboxValue": 10,
  "structureOrdinaryBoxes": 70,
  "structureDamagePoints": 140,
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "Version 2: 2E/SF",
    "page": 1,
    "archiveMember": "Shadows/Ships of the Fleet/shadow regeneration outpost.pdf",
    "sha256": "5ced9c6796f807129cbbf6e11d5b239adc720e198d40e2667b05e29e469448cb"
  },
  "selectable": false,
  "verification": {
    "readyForCombat": false,
    "blockedBy": [
      "Exact damage-cell and arc review",
      "Scenario valuation",
      "Multi-bay Fighter Bomb and pivot integration",
      "Integrated acceptance"
    ]
  }
});
export const OUTPOST_ID='shadow-regeneration-outpost-v2-2e-sf';
export const outpostScenarioValuation=id=>{const m=typeof id==='string'&&/^shadow-regeneration-outpost-v2-2e-sf-scenario-cp([1-9][0-9]{0,6})$/.exec(id);return m?Number(m[1]):null;};
export function outpostScenarioId(value){if(!Number.isSafeInteger(value)||value<1||value>9999999)throw new RangeError('Enter a positive whole scenario combat-point value');return OUTPOST_ID+'-scenario-cp'+value;}
export const isShadowOutpost=h=>h?.source?.sha256===OUTPOST.source.sha256&&h?.shadow?.regenerationOutpost===true;

const int=n=>Number.isSafeInteger(n)&&n>=0;

const fail=m=>{throw new RangeError(m)};

export function outpostDeployment(h,{speed=0,scenarioAuthorised=false,valuation=null,environment="normal-space"}={}){
 if(!isShadowOutpost(h)||scenarioAuthorised!==true||!int(valuation)||valuation<1||speed!==0||environment!=="normal-space")fail("Outpost requires explicit scenario valuation and stationary normal-space deployment");
 return {speed:0,combatPoints:valuation,scenarioOnly:true};
}

export function outpostPivot({state,turn,direction,freeThrust,spent=0,allocation,ratings,operational=true}){
 if(!state||state.speed!==0||!int(turn)||turn<1||!int(freeThrust)||!int(spent)||state.outpostPivotTurn===turn||operational!==true||![-1,1].includes(direction)||!int(state.facing)||state.facing>5||!allocation||typeof allocation!=='object'||Array.isArray(allocation)||!ratings||typeof ratings!=='object'||Array.isArray(ratings))fail("Illegal Outpost pivot");
 if(Object.entries(allocation).some(([id,n])=>!int(n)||!int(ratings[id])||n>ratings[id])||Object.values(allocation).reduce((a,b)=>a+b,0)!==5||freeThrust-spent<5)fail("Allocate five available Bio-Drive thrust");
 return {...state,facing:(state.facing+direction+6)%6,motionFacing:(state.facing+direction+6)%6,outpostPivotTurn:turn,thrustSpent:spent+5,allocation:{...allocation}};
}

export function outpostStructureCells(h,s){
 if(!isShadowOutpost(h)||s?.kind!=="structure")return [];
 const cells=(s.damageBoxes??[]).filter(x=>x.value===10).map(x=>x.id);
 if(cells.length!==7||new Set(cells).size!==7)fail("Outpost requires seven reviewed ten-point cells");
 return cells;
}

export function outpostBayOptions({bays,damaged=[],deactivated=[],availablePurchases,freeStructure,used=[]}){
 if(!Array.isArray(bays)||bays.length!==4||new Set(bays.map(b=>b.id)).size!==4||!int(availablePurchases)||!int(freeStructure))fail("Four physical Outpost hangars required");
 return bays.map(b=>({...b,maximum:damaged.includes(b.id)||deactivated.includes(b.id)||used.includes(b.id)?0:Math.min(6,availablePurchases,freeStructure)}));
}

export function validateOutpostLaunches({options,orders,availablePurchases,freeStructure}){
 if(!Array.isArray(orders)||orders.length>4||!int(availablePurchases)||!int(freeStructure))fail("Invalid Outpost launch declaration");
 let total=0;const seen=new Set();
 for(const o of orders){const b=options.find(x=>x.id===o.hangarId);if(!b||seen.has(o.hangarId)||!int(o.count)||o.count<1||o.count>b.maximum||!int(o.range)||o.range>10||o.inArc!==true)fail("Invalid Outpost hangar launch");seen.add(o.hangarId);total+=o.count;}
 if(total>Math.min(availablePurchases,freeStructure))fail("Shared Outpost fighter pool exceeded");
 return total;
}

export function outpostIssues(h){
 if(h?.shadow?.regenerationOutpost!==true&&h?.source?.sha256!==OUTPOST.source.sha256)return [];
 const issues=[],bad=(path,message)=>issues.push({path,message}),sys=h?.scs?.systems??[];
 if(!isShadowOutpost(h)||h.class!=="enormous"||h.shadow?.primaryOnly!==true||h.shadow?.bioDrive!==true||h.shadow?.integratedPilot!==true||h.shadow?.repairRestrictions!==true||h.shadow?.phasingDrive===true)bad("shadow.regenerationOutpost","Source-locked primary-only Shadow base capabilities required");
 if(h.scenarioOnly!==true||h.id===OUTPOST_ID&&h.combatPoints!==null||h.id!==OUTPOST_ID&&outpostScenarioValuation(h.id)!==h.combatPoints)bad("combatPoints","Unpriced source or explicitly valued scenario identity required");
 if((h.selectable||h.automaticCombatReady)&&(h.importContractVersion!==2||h.activationEvidence?.approvalMode!=='source-reviewed'||h.activationEvidence.hullId!==OUTPOST_ID||h.activationEvidence.sourceSha256!==OUTPOST.source.sha256))bad("selectable","Outpost requires exact source-reviewed scenario admission");
 if(h.jumpDelay!==null||h.initiativeBonus!==2||h.pivotCost!==5||h.engineEfficiency!==null||h.extraPower!==0||h.defence?.forward!==21||h.defence?.aft!==21||h.defence?.port!==21||h.defence?.starboard!==21)bad("movement","Match printed stationary pivot and combat values");
 if(h.hangar?.fighters!==24||h.hangar?.shuttles!==0||sys.filter(x=>x.kind==="hangar").length!==4)bad("hangar","Four six-fighter hangars required");
 if(sys.filter(x=>x.kind==="energy-diffuser").length!==4||h.shadow?.diffusers?.some(x=>x.dischargeRate!==20)||sys.filter(x=>x.kind==="self-repair").length!==2||sys.filter(x=>x.kind==="thruster").length!==4||sys.filter(x=>x.kind==="sensor").length!==2)bad("scs.systems","Match original physical systems");
 if((h.weaponMounts??[]).length!==4||h.weaponMounts?.some(x=>x.weaponId!=="molecular-slicer-beam"))bad("weaponMounts","Four printed standard slicers required");
 try{const structure=sys.find(x=>x.kind==="structure");outpostStructureCells(h,structure);if(structure.boxes!==77||structure.damageBoxes.length!==77||structure.damageBoxes.filter(b=>b.value!==10).length!==70)fail("Outpost has seven megaboxes plus seventy ordinary structure boxes (140 points)");}catch(e){bad("scs.systems",e.message);}
 return issues;
}

export function outpostScenarioContext({privateFleets=false,environment='normal-space',terrainType='clear-space',hazards=[],deploymentMode='free',planetCracker=false}={}){
 return !privateFleets&&environment==='normal-space'&&terrainType==='clear-space'&&!hazards.length&&deploymentMode==='free'&&!planetCracker;
}
export function outpostScenarioFromRows(rows){
 const values={};
 for(const row of rows){
  const t=typeof row.private_state_json==='string'?JSON.parse(row.private_state_json).trial:row.private_state?.trial,id=t?.libraryId;
  if(id===OUTPOST_ID)fail('Choose an explicit scenario valuation for the Regeneration Outpost');
  const value=outpostScenarioValuation(id);
  if(value!==null)values[row.id]=value;
 }
 return Object.keys(values).length?{authorised:true,valuations:values}:null;
}
