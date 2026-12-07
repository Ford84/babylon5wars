"""One-time reviewed three-way reconciliation of Stage 7 and Stage 8.
Only the pinned common ancestor and two reviewed branch revisions are accepted.
Disjoint changes are retained verbatim; unexpected overlaps stop the merge.
"""
import subprocess as sp
from pathlib import Path
from array import array
BASE='3a7a51edf0dd2ccf5ab2eb5815347532192c407f'
MAIN='7ecb0979e68c712c9115553694b4f27921f68994'
STAGE8='c921b4a0f92ce877d21e115d811078a3a5914f71'
def git(*args):
 return sp.check_output(['git',*args],text=True)
def lines(rev,path):return git('show',rev+':'+path).splitlines(keepends=True)
def diff(a,b):
 n,m=len(a),len(b)
 dp=[array('I',[0])*(m+1) for _ in range(n+1)]
 for i in range(n-1,-1,-1):
  for j in range(m-1,-1,-1):
   dp[i][j]=1+dp[i+1][j+1] if a[i]==b[j] else max(dp[i+1][j],dp[i][j+1])
 i=j=0;out=[];h=None
 while i<n or j<m:
  if i<n and j<m and a[i]==b[j]:
   if h is not None:out.append(h);h=None
   i+=1;j+=1;continue
  if h is None:h=[i,i,[]]
  if j<m and (i==n or dp[i][j+1]>=dp[i+1][j]):
   h[2].append(b[j]);j+=1
  else:i+=1;h[1]=i
 if h is not None:out.append(h)
 return out
def resolve(path,old,m,s):
 if m==s:return m
 if not old:return s+m
 if path=='shared/battle-command-operations.mjs' and 'enterJump(s,unit,command.pointId)' in old:
  return m.replace("isOrbitalSatellite(hullProfile(unit.private_state.trial.libraryId))","(isOrbitalSatellite(hullProfile(unit.private_state.trial.libraryId))||isStarbase(baseHull(unit.private_state.trial.libraryId)))").replace('Orbital satellite cannot enter','Stationary installation cannot enter')
 if path=='shared/battle-command-power.mjs' and 'if(purchasedThrust&&' in old:
  return s.replace('isStarbase(hull)||','isStarbase(hull)||isOrbitalSatellite(hull)||',1)
 if path=='shared/battle-initialisation.mjs':
  if 'rulesRevision:RULES_REVISION' in old:
   return s.replace('rulesRevision:RULES_REVISION,','rulesRevision:RULES_REVISION,...(isOrbitalSatellite(hull)?{satelliteControl:t.satelliteControl??\'open-space\'}:{}),',1)
  if 'return {id:row.id' in old:
   return s.replace('trial:true,combatPoints:','trial:true,...(isOrbitalSatellite(hull)?{satelliteControl:n.satelliteControl}:{}),combatPoints:',1)
 if path=='shared/battle-movement-phase.mjs':
  if 'if(current)t.hyperspaceCurrent' in old:
   return m.replace('const immobile=isOrbitalSatellite(hullProfile(t.libraryId));','const base=isStarbase(hullProfile(t.libraryId)),immobile=base||isOrbitalSatellite(hullProfile(t.libraryId));').replace('if(immobile&&!t.osatTowed)','if(base||immobile&&!t.osatTowed)')
  if 'const previousSpeed=state.speed' in old:return m
 if path=='shared/ship-condition.mjs':
  if 'freeThrust:' in old:return s.replace('isStarbase(hull)||','isStarbase(hull)||isOrbitalSatellite(hull)||',1)
  if 'verifiedEngineThrustLoss=' in old:return s.replace('isStarbase(hullProfile(n.libraryId))?','(isStarbase(hullProfile(n.libraryId))||isOrbitalSatellite(hullProfile(n.libraryId)))?',1)
 if path=='shared/vorchan-damage.mjs' and 'let section=isLightCombatVessel' in old:
  return s.replace("let section=isLightCombatVessel(hull)?","let section=isLightCombatVessel(hull)||isOrbitalSatellite(hull)?",1).replace('if(!base&&!isLightCombatVessel','if(!base&&!isOrbitalSatellite(hull)&&!isLightCombatVessel',1)
 if path=='src/PowerActions.jsx' and 'maxThrust=' in old:
  return s.replace('maxThrust=isStarbase(hull)||','maxThrust=isStarbase(hull)||isOrbitalSatellite(hull)||',1)
 if path=='worker/staging-routes.mjs' and 'fleet.map((x,i)' in old:
  return s.replace('...(x.baseRotation?{baseRotation:x.baseRotation}:{}),','...(x.baseRotation?{baseRotation:x.baseRotation}:{}),...(x.satelliteControl?{satelliteControl:x.satelliteControl}:{}),')
 raise RuntimeError('Unreviewed overlapping change in '+path+'\nBASE:\n'+old+'\nMAIN:\n'+m+'\nSTAGE8:\n'+s)
def apply(a,start,end,edits):
 out=[];pos=start
 for x,y,v in sorted(edits,key=lambda e:(e[0],e[1])):
  assert x>=pos,(x,pos)
  out+=a[pos:x]+v;pos=y
 return ''.join(out+a[pos:end])
def merge(path):
 a=lines(BASE,path);m=diff(a,lines(MAIN,path));s=diff(a,lines(STAGE8,path))
 # Edits overlap only when they replace a common base line or insert at
 # the same point. An insertion just before a replacement is independent.
 edits=[(*e,'main') for e in m]+[(*e,'stage8') for e in s]
 def overlap(e,f):
  x,y,_,_=e;p,q,_,_=f
  if x==y and p==q:return x==p
  if x==y:return p<x<q
  if p==q:return x<p<y
  return max(x,p)<min(y,q)
 groups=[]
 for e in edits:
  hits=[g for g in groups if any(overlap(e,f) for f in g)]
  if not hits:groups.append([e]);continue
  g=[e]
  for h in hits:g+=h;groups.remove(h)
  groups.append(g)
 combined=[]
 for g in groups:
  start=min(e[0] for e in g);end=max(e[1] for e in g)
  ml=[e[:3] for e in g if e[3]=='main'];sl=[e[:3] for e in g if e[3]=='stage8']
  if ml and sl:
   v=resolve(path,''.join(a[start:end]),apply(a,start,end,ml),apply(a,start,end,sl))
   assert v
   combined.append([start,end,v.splitlines(keepends=True)])
  else:combined.extend(ml or sl)
 return apply(a,0,len(a),combined)
assert git('merge-base','HEAD',MAIN).strip()==BASE
assert git('rev-parse','MERGE_HEAD').strip()==MAIN
paths=git('diff','--name-only','--diff-filter=U').splitlines()
allowed={
 'shared/advanced-ship-state.mjs','shared/automated-battle.mjs','shared/ballistic-battle.mjs','shared/battle-command-operations.mjs','shared/battle-command-power.mjs','shared/battle-initialisation.mjs','shared/battle-movement-phase.mjs','shared/battle-tractors.mjs','shared/fleet-setup.mjs','shared/movement-options.mjs','shared/ship-condition.mjs','shared/vorchan-damage.mjs','shared/vorchan-stage-server.mjs','shared/weapon-targeting.mjs','src/PowerActions.jsx','worker/staging-routes.mjs'
}
assert set(paths)<=allowed,paths
for path in paths:
 result=merge(path)
 assert not any(l.startswith(('<<<<<<<','=======','>>>>>>>')) for l in result.splitlines())
 Path(path).write_text(result)
 sp.run(['git','add',path],check=True)
 print('Resolved',path)
assert not git('diff','--name-only','--diff-filter=U').strip()
# Semantic tripwires for the critical combined paths.
checks={
 'shared/automated-battle.mjs':['rotateStarbase(','satellitePivotOptions(','refreshSatelliteControl('],
 'shared/ship-condition.mjs':['systemDamageCapacity(hull,s)','satelliteWeaponsLocked(','baseReactorCritical(','isStarbase(hull)||isOrbitalSatellite(hull)||'],
 'shared/battle-movement-phase.mjs':['immobile=base||isOrbitalSatellite','if(base||immobile&&!t.osatTowed)'],
 'shared/battle-initialisation.mjs':['validateSatelliteDeployment(','validateBaseDeployment(','satelliteControl:n.satelliteControl','baseRotation:n.baseRotation'],
 'shared/vorchan-damage.mjs':['isStarbase(hull)','isOrbitalSatellite(hull)','systemDamageCapacity('],
 'worker/staging-routes.mjs':['baseRotation:x.baseRotation','satelliteControl:x.satelliteControl'],
 'src/PowerActions.jsx':['maxThrust=isStarbase(hull)||isOrbitalSatellite(hull)||','baseDemand:baseSectionPowerDemand'],
}
for path,needles in checks.items():
 content=Path(path).read_text()
 for n in needles:assert n in content,(path,n)
print('All reviewed overlap and preservation checks passed.')
