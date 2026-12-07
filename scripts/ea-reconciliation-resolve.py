"""Conservative reconciliation of exact EA/main commits.
Run only after git -c merge.conflictStyle=diff3 merge --no-commit --no-ff MAIN.
Leaves semantic conflicts unmerged. Never modifies refs.
"""
import difflib,json,pathlib,re,subprocess
MAIN='4f52cc541808e202810ba83adcd75ce8b9687207'
EA='7aa113aac318695b8ac6e9acca906869cba3554c'
BASE='bc47d49d3115c8d13ec3c698adfa917765d1bd51'
def git(*args): return subprocess.check_output(['git',*args],text=True)
def source(ref,p): return git('show',ref+':'+p)
def union(a,b): return list(dict.fromkeys([*a,*b]))
def require(ok,message):
    if not ok: raise ValueError(message)
def merge_map(base,main,ea):
    result=main.copy()
    for k,v in ea.items():
        if k not in base:
            require(k not in main or main[k]==v,'New key collision '+k)
            result[k]=v
        elif v!=base[k]:
            require(k in main and (main[k]==base[k] or main[k]==v),'Changed key collision '+k)
            result[k]=v
    require(not (set(base)-set(ea)),'EA deletes map keys')
    return result
def registry(p):
    m,e,b=[source(ref,p) for ref in [MAIN,EA,BASE]]
    if p.endswith('ship-activations.json'):
        a,c,d=map(json.loads,[m,e,b])
        require(a['version']==c['version']==d['version'] and set(d['enabled'])<=set(c['enabled']),'Activation registry incompatible')
        a['enabled']=sorted(union(a['enabled'],c['enabled']))
        return json.dumps(a,indent=2,ensure_ascii=False)+'\n'
    if p.endswith('ship-acceptance-evidence.json'):
        a,c,d=map(json.loads,[m,e,b])
        require(a['version']==c['version']==d['version'],'Evidence version mismatch')
        a['records']=merge_map(d['records'],a['records'],c['records'])
        return json.dumps(a,indent=2,ensure_ascii=False)+'\n'
    if p.endswith('imported-weapons.mjs'):
        pat=r"^import weapon\d+, \{behaviours as behaviours\d+, modeOverrides as overrides\d+\} from '([^']+)';$"
        mp,ep,bp=[re.findall(pat,t,re.M) for t in (m,e,b)]
        require(mp and ep and mp[:len(bp)]==bp and ep[:len(bp)]==bp,'Weapon index not append-only')
        paths=union(mp,ep)
        # Preserve main indices and all remaining exports, replace only generated import and definition list.
        start=re.search(pat,m,re.M).start()
        end=list(re.finditer(pat,m,re.M))[-1].end()
        imp='\n'.join(f"import weapon{i}, {{behaviours as behaviours{i}, modeOverrides as overrides{i}}} from '{path}';" for i,path in enumerate(paths))
        defs=','.join(f'{{record:weapon{i},behaviours:behaviours{i},modeOverrides:overrides{i}}}' for i in range(len(paths)))
        out=m[:start]+imp+m[end:]
        out,n=re.subn(r'export const IMPORTED_WEAPON_DEFINITIONS=Object.freeze\(\[.*?\]\);','export const IMPORTED_WEAPON_DEFINITIONS=Object.freeze(['+defs+']);',out,count=1,flags=re.S)
        require(n==1,'Unexpected weapon index format')
        return out
    if p.endswith('imported-ships.mjs'):
        pat=r'^import source\d+ from "([^"]+)";$'
        mp,ep,bp=[re.findall(pat,t,re.M) for t in (m,e,b)]
        require(mp and ep and mp[:len(bp)]==bp and ep[:len(bp)]==bp,'Hull index not append-only')
        paths=union(mp,ep)
        start=re.search(pat,m,re.M).start()
        end=list(re.finditer(pat,m,re.M))[-1].end()
        imp='\n'.join(f'import source{i} from "{path}";' for i,path in enumerate(paths))
        out=m[:start]+imp+m[end:]
        out,n=re.subn(r'(export const IMPORTED_SHIP_PATHS=Object.freeze\()\[[\s\S]*?\](\);)',lambda x:x[1]+json.dumps(paths,indent=2)+x[2],out,count=1)
        require(n==1,'Unexpected hull paths index format')
        out,n=re.subn(r'(export const IMPORTED_SHIP_DEFINITIONS=Object.freeze\()\[[^\]]*\](\.flat\(\)\);)',lambda x:x[1]+'['+','.join('source'+str(i) for i in range(len(paths)))+']'+x[2],out,count=1)
        require(n==1,'Unexpected hull definition index format')
        return out
    raise ValueError('Unknown registry')
def promote(o,t):
    pat=r'const promotedIds=new Set\((\[.*?\])\);'
    a,b=[json.loads(re.search(pat,x).group(1)) for x in (t,o)]
    return 'const promotedIds=new Set('+json.dumps(union(a,b),separators=(',',':'))+');\n'
def imports_only(t):
    return all(re.fullmatch(r"import [^;\n]+ from ['\"][^'\"]+['\"];",x.strip()) for x in t.splitlines() if x.strip())
def import_union(o,t):
    lines=union(t.splitlines(),o.splitlines())
    # Refuse duplicate imported local names, even if their source differs.
    names=[]
    for line in lines:
        if not line.strip(): continue
        clause=line.split(' from ')[0][len('import '):].strip()
        if clause.startswith('{'):
            names.extend(x.strip().split(' as ')[-1] for x in clause.strip('{}').split(','))
        elif clause.startswith('* as '): names.append(clause[5:].strip())
        elif ',' not in clause: names.append(clause)
        else: raise ValueError('Mixed import requires review')
    require(len(names)==len(set(names)),'Duplicate import binding')
    return '\n'.join(lines)+'\n'
# Token-level merging is restricted to mechanical, disjoint edits in a small reviewed
# set of functions. No simultaneous insertions at the same token or overlapping edits.
def tokens(t):
    return re.findall(r'\s+|[A-Za-z_$][\w$]*|\d+(?:\.\d+)?|[^\w\s]',t)
def edits(b,v):
    return [(i,j,v[k:l]) for tag,i,j,k,l in difflib.SequenceMatcher(None,b,v,autojunk=False).get_opcodes() if tag!='equal']
def disjoint(o,b,t):
    bt=tokens(b)
    if len(bt)>1800: return None
    a,c=edits(bt,tokens(o)),edits(bt,tokens(t))
    all_edits=c.copy()
    for x in a:
        if x in all_edits: continue
        i,j,_=x
        for k,l,_ in c:
            # touching insertions are ambiguous; reject insertion within/boundary of replacement.
            if (i==j and k<=i<=l) or (k==l and i<=k<=j) or (max(i,k)<min(j,l)):
                return None
        all_edits.append(x)
    out=bt.copy()
    for i,j,replacement in sorted(all_edits,key=lambda x:(x[0],x[1]),reverse=True):out[i:j]=replacement
    return ''.join(out)
def resolve(p,o,b,t):
    if o==t:return o,'identical'
    if b==o:return t,'main-only'
    if b==t:return o,'EA-only'
    if not b.strip() and imports_only(o) and imports_only(t):
        try:return import_union(o,t),'independent imports'
        except ValueError:return None,None
    if p=='docs/rules-index.md' and not b.strip():
        return t.rstrip()+'\n\n'+o.lstrip(),'append both source notes'
    if p=='shared/weapon-catalog.mjs' and 'const promotedIds=new Set(' in o and 'const promotedIds=new Set(' in t:
        return promote(o,t),'union reviewed promotions; LH remains gated'
    if p=='shared/ship-mechanic-registry.mjs' and not b.strip():
        return t.rstrip()+'\n'+o,'independent source-rule keys'
    if p=='shared/fighter-catalog.mjs' and '...EARTH_FIGHTER_CATALOG' in o and 'TARZA_SOURCE' in t:
        require('TARZA_SOURCE]);' in t,'Unexpected fighter index')
        return t.replace('TARZA_SOURCE]);','TARZA_SOURCE,...EARTH_FIGHTER_CATALOG]);'),'retain Tarza and Tishann; append EA fighters'
    if p=='shared/advanced-ship-state.mjs' and 'const boost=sensorBoostPlan' in o and 'baseSectionPowerDemand' in t:
        return o.splitlines()[0]+'\n'+t.replace('extraEWCost(hull.sensorStrength+crewFor(hull).sensorStrength,extraEW)','boost.power'),'preserve base network and sensor-specific power cost'
    if p=='shared/advanced-ship-state.mjs' and 'const allocation=' in o and 'b.baseNetwork' in t:
        return t.replace('turn,purchasedThrust,extraEW,','turn,purchasedThrust,extraEW,...(hasMultipleSensors(hull)&&extraEW?{sensorBoostId:boost.arrayId}:{}),',1),'preserve both allocation fields'
    if p=='shared/battle-command-power.mjs' and 'if(purchasedThrust' in o and 'isOrbitalSatellite(hull)' in t:
        return t.splitlines()[0]+'\n'+o.splitlines()[1]+'\n','preserve station thrust prohibition and EA array checks'
    if p=='shared/ballistic-battle.mjs' and 'baseBallisticLaunchRange' in t and 'rangeLoss:loss' in o:
        return t.replace('maximumTravelRange:reduce(base.maximumTravelRange)}','maximumTravelRange:reduce(base.maximumTravelRange),...(base.magazine?{rangeLoss:loss}:{})}'),'retain starbase launch range and missile range loss'
    if p=='shared/ballistic-battle.mjs' and 'publicShipMissileSalvo' in o and 'ballisticProfile(x.weaponId)' in t:
        return o.replace("x.missileType?'Missile':x.name??'Torpedo ×'+x.count","x.missileType?'Missile':x.name??(ballisticProfile(x.weaponId)?.magazine?'Missile':'Torpedo')+' ×'+x.count"),'retain private warhead redaction and legacy marker'
    if p=='shared/ballistic-weapons.mjs' and "label:profile.magazine?'Ship Missile Attack'" in o:
        return o,'generic magazine roll label prevents warhead disclosure'
    if p=='shared/battle-passive.mjs' and 'purchasedUsableEW' in o and 'offensiveLimited' in t:
        return t.replace('(effective.sensorStrength>0?(t.powerAllocation?.extraEW??0):0)','purchasedUsableEW(effective,t.powerAllocation)'),'retain LCV offensive limitation and usable EW'
    if p=='shared/fighter-ship-combat.mjs' and 'interceptorWebForAttack' in o and 'hitGeometry:' in t:
        geom=t.split('weapon,hitGeometry:',1)[1].split(',range,incoming',1)[0]
        return o.replace('weapon,range,incoming','weapon,hitGeometry:'+geom+',range,incoming',1),'retain hit geometry and interceptor web/snap fire'
    if p=='shared/flyer-fire.mjs' and 'interceptorWebForAttack' in o and 'profile.weapon.guns??1' in t:
        return o.replace('guns:1,linked:false','guns:profile.weapon.guns??1,linked:profile.weapon.linked===true'),'retain armed T’Rakh linked guns and EA web/chaff'
    if p=='shared/flash-damage.mjs' and 'export function replayFlashAttack' in o and 'baseSectionLedger' in t:
        return o.replace('missileFlash=null})','missileFlash=null,baseSectionLedger={}})'),'retain both flash replay inputs'
    if p=='shared/flash-damage.mjs' and 'Invalid Flash missile' in o and 'ledger=structuredClone(baseSectionLedger)' in t:
        return o.replace('let cursor=0;','let cursor=0,ledger=structuredClone(baseSectionLedger);'),'retain base section ledger and flash missile damage'
    if p=='shared/vorchan-damage.mjs' and 'sourceHitLocationOverride' in o and 'baseBearingSections' in t:
        return t.replace('let section=',"const sourceOverride=sourceHitLocationOverride(hull,incoming,locationRoll);if(sourceOverride)return sourceOverride;\n let section=",1),'retain source-specific Olympus override and main geometry'
    if p=='shared/weapon-resolution.mjs' and 'calledShot:shot.calledShot' in t and "shot.mode==='Pulse'" in o:
        require(o.strip()==t.replace('...(shot.calledShot?{calledShot:shot.calledShot}:{}),','').strip(),'Unanticipated resolution change')
        return t,'main includes EA pulse field and called shots'
    if p=='shared/weapon-targeting.mjs' and 'interceptorWeb' in o and 'calledSection:called.section' in t:
        return t.replace('baseDefence:defence,','baseDefence:defence,...(interceptorWeb?{interceptorWeb}:{}),',1),'retain called-shot and interceptor breakdown'
    # Small mechanical hunks only; remaining semantics reviewed by hand.
    if p in {'shared/battle-combat-phase.mjs','shared/fighter-hangar.mjs','shared/fighter-ballistic.mjs','shared/ballistic-craft-impact.mjs','shared/battle-command-dispatch.mjs','shared/ship-condition.mjs'} and b.strip():
        v=disjoint(o,b,t)
        if v is not None: return v,'disjoint token edits; integration test required'
    return None,None
pattern=re.compile(r'^<<<<<<< [^\n]*\n(.*?)^\|\|\|\|\|\|\| [^\n]*\n(.*?)^=======\n(.*?)^>>>>>>> [^\n]*\n?',re.M|re.S)
files=git('diff','--name-only','--diff-filter=U').splitlines()
results=[]
for p in files:
    path=pathlib.Path(p)
    original=path.read_text()
    row={'path':p,'resolutions':[],'remaining':0}
    try:
        if p in {'shared/imported-weapons.mjs','shared/imported-ships.mjs','shared/ship-acceptance-evidence.json','shared/ship-activations.json'}:
            updated=registry(p)
            row['resolutions'].append('append-only registry union, main entries retained')
        elif p=='shared/weapons/class-s-missile-rack.mjs':
            # Identical executable basic profile; preserve current main source card and evidence.
            updated=source(MAIN,p)
            row['resolutions'].append('preserve main reviewed Dag’Kur card and fingerprint')
        else:
            def choose(match):
                o,b,t=match.groups()
                v,why=resolve(p,o,b,t)
                if v is None:return match.group(0)
                row['resolutions'].append(why);return v
            updated=pattern.sub(choose,original)
        path.write_text(updated)
        row['remaining']=len(re.findall(r'^<<<<<<< ',updated,re.M))
        if not row['remaining']:
            subprocess.run(['git','add','--',p],check=True)
        elif row['resolutions']:
            row['partial']=True
    except Exception as e:
        path.write_text(original)
        row['resolutions']=[];row['remaining']=len(re.findall(r'^<<<<<<< ',original,re.M));row['error']=str(e)
    results.append(row)
out=pathlib.Path('/tmp/ea-reconciliation')
out.mkdir(exist_ok=True)
(out/'report.json').write_text(json.dumps(results,indent=2,ensure_ascii=False)+'\n')
remaining=git('diff','--name-only','--diff-filter=U').splitlines()
print(json.dumps({'originalConflicts':len(files),'fullyResolved':len(files)-len(remaining),'unresolved':remaining,'resolvedHunks':sum(len(r['resolutions']) for r in results)},indent=2))
for row in results:
    print(row['path'],row['remaining'],', '.join(row['resolutions']),row.get('error',''))
# Patch is against EA, containing all staged automatic and explicit resolutions.
# Save conflict worktree files separately; do not create a merge commit with conflicts.
(out/'staged.patch').write_bytes(subprocess.check_output(['git','diff','--cached','--binary',EA]))
for p in remaining:
    dest=out/'unresolved'/p
    dest.parent.mkdir(parents=True,exist_ok=True)
    dest.write_bytes(pathlib.Path(p).read_bytes())
