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
        out,n=re.subn(r'(export const IMPORTED_SHIP_MODULE_PATHS=Object.freeze\()\[[\s\S]*?\](\);)',lambda x:x[1]+json.dumps(paths,indent=2)+x[2],out,count=1)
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
    if p=='scripts/ship-capability-report.mjs' and 'IMPORT_SYSTEM_KINDS' in o and "'quarters'" in t:
        return t.replace("'drive']);","'drive','reload-rack']);",1),'retain quarters, OSAT classes and reload racks'
    if p=='scripts/ship-capability-report.mjs' and "'Earth Alliance'" in o and 'validateStarbaseLayout' in t:
        return t.replace("'Narn Regime'].includes","'Narn Regime','Earth Alliance'].includes",1),'retain base layout validation and EA faction'
    if p=='shared/ballistic-craft-impact.mjs' and 'warheadModifier' in o and "label:ballisticSalvoProfile(salvo).magazine" in t:
        return o,'preserve fighter warhead modifier and non-disclosing attack label'
    if p=='shared/combat-flyers.mjs' and 'interceptorWeb' in o and 'Attached pod cannot fire' in t:
        return o.replace('const blockers=[];',"const blockers=[];if(isArmedBreachingPod(craft)&&craft.podAttachment)blockers.push('Attached pod cannot fire');",1),'retain attached-pod restriction and EA interceptor web'
    if p=='shared/battle-initialisation.mjs' and 'const n=' in o and 'ammunitionReserves' in t:
        return t.replace('fighterComplement:t.fighterFlights?', '...(fighters.yMissileReserve?{yMissileReserve:fighters.yMissileReserve}:{}),fighterComplement:t.fighterFlights?',1),'retain typed reserves, legacy Y reserve, base/OSAT initialization'
    if p=='shared/battle-initialisation.mjs' and 'purchaseShipMissiles' in o and 'satelliteControl:n.satelliteControl' in t:
        return t.replace('boarding.points,','boarding.points+purchaseShipMissiles(hull,t.missileLoadout??{}).points,',1),'retain missile cost and base/OSAT deployment state'
    if p=='shared/ship-condition.mjs' and 'sensorPool' in o and 'baseSensorStrength' in t:
        # Main base sensor loss uses local arrays, not the ordinary global sensor loss.
        prefix=t.split(':dead(sensor?',1)[0]+':'
        prefix=prefix.replace('-havoc.sensors)', '-havoc.sensors-harmLossForTurn(trial,turn))')
        return prefix+o.removeprefix(' sensorStrength:'),'retain base-local sensor network, HARM and non-base sensor arrays'
    if p=='shared/ship-condition.mjs' and 'SHIP_MISSILE_RACKS' in o and 'isOrbitalSatellite' in t:
        return o.replace("if(sys?.kind==='control'", "if(isOrbitalSatellite(hullProfile(trial.libraryId))&&sys?.kind==='thruster')continue;if(sys?.kind==='control'",1).replace("sys.kind!=='passengers'","sys.kind!=='passengers'&&sys.kind!=='quarters'",1),'retain satellite thruster and quarters exclusions and magazine checks'
    if p=='shared/ship-condition.mjs' and 'sensorArrayLoss' in o and 'baseSensorLoss' in t:
        return t.replace('else e.sensorLoss+=loss;', 'else if(hasMultipleSensors(hullProfile(trial.libraryId))){e.sensorArrayLoss??={};e.sensorArrayLoss[id]=(e.sensorArrayLoss[id]??0)+loss;}else e.sensorLoss+=loss;',1),'retain distinct starbase, multi-array and single-sensor critical handling'
    if p=='shared/fighter-ammunition.mjs' and 'dummyMissiles(x)' in o and 'integer(profile.reloadRate,1)' in t:
        return o.replace('!integer(stock,1)||','!integer(stock,1)||!integer(profile.reloadRate,1)||',1),'retain dummy occupancy and reject unsupported reload rate'
    if p=='shared/fighter-ammunition.mjs' and not b.strip() and 'carrierAmmunitionStocks' in t and 'fighterMissileLoss' in o:
        return t.rstrip()+'\n'+o,'retain typed stock helpers and EA-specific purchase/damage helpers; caller migration pending'
    if p=='shared/fleet-setup.mjs' and not b.strip() and 'purchaseShipMissiles(ship' in o and 'validateSatelliteDeployment' in t:
        return t+o,'retain base and OSAT validation plus missile loadout validation'
    if p=='shared/ballistic-ship-tier.mjs' and 'baseSectionInitial' in t and 'HARM Sensor Disruption' in o:
        return o.replace('attacks,choices:{},initial:', 'attacks,choices:{},baseSectionInitial:structuredClone(s.baseSectionChoices??{}),initial:',1),'retain base section initial ledger and HARM/revelation'
    if p=='shared/ballistic-ship-tier.mjs' and 'harmSensorLoss' in o and 'r.baseSectionLedger' in t:
        return t.splitlines()[0]+'\n'+o,'retain base ledger update and missile outcome details'
    if p=='tests/weapon-catalog.test.mjs' and 'length,60' in o and 'length,46' in t and 'length,42' in b:
        return o.replace('length,60','length,63'),'exact count union: 42 baseline +4 main +18 EA minus shared Class-S promotion; verify on runtime'

    if p=='shared/ballistic-profiles.mjs' and 'checkedProfiles' in t and 'CLASS_LH_MISSILE_RACK' in o:
        start=t.index('// Both active')
        return "import LIGHT_MOLECULAR_TORPEDO from './weapons/light-molecular-torpedo.mjs';\n"+o.split('export const shipBallisticProfile=')[0].replace('[Y_FIGHTER_MISSILE.id]:Y_FIGHTER_MISSILE}', '[Y_FIGHTER_MISSILE.id]:Y_FIGHTER_MISSILE,[LIGHT_MOLECULAR_TORPEDO.id]:LIGHT_MOLECULAR_TORPEDO}')+t[start:],'retain route checks, EA missiles and molecular torpedoes'
    if p=='shared/ballistic-ship-tier.mjs' and 'advanceFlashMissile' in o and 'baseSectionLedger:ledger' in t:
        return o.replace('s.turn,die);tier.attacks','s.turn,die,ledger);if(r.baseSectionLedger)ledger=r.baseSectionLedger;tier.attacks',1).replace('choices:tier.choices[a.salvo.id]??{}}','choices:tier.choices[a.salvo.id]??{},baseSectionLedger:ledger,turn:s.turn}',1),'retain specialist replay and base ledger'
    if p=='shared/battle-view.mjs' and 'fighterAmmunitionView' in o and 'navigatorActive:fighterNavigatorActive' in t:
        a=o[o.index('return fighterAmmunitionView('):o.index('}).filter(x=>x.status',o.index('return fighterAmmunitionView('))]
        a=a.replace('{...d,sameHexPrevious:', '{...d,navigatorActive:fighterNavigatorActive(d),sameHexPrevious:',1)
        return t.replace('return {...d,navigatorActive:fighterNavigatorActive(d),sameHexPrevious:s.approaches?.[f.id]||{}};',a,1),'retain main battle phase projections and EA ammo redaction'
    if p=='shared/fighter-support.mjs' and 'navigatorBonus(f,d)' in o and 'navigatorActive:' in t:
        return t.replace('d.initiativeBonus+(fighterNavigatorActive(f,d)?d.optionalNavigator.initiativeBonus:0)','d.initiativeBonus+(d.navigatorOption?navigatorBonus(f,d):fighterNavigatorActive(f,d)?d.optionalNavigator.initiativeBonus:0)'), 'keep EA and main navigator initiative'
    if p=='shared/fighter-support.mjs' and 'navigatorBonus(n,d)' in o and 'navigatorDisabled=true' in t:
        return t.replace('else if(total>=12&&fighterNavigatorActive(n,d))','else if(total>=12&&d.navigatorOption&&navigatorBonus(n,d)>0){c.specialLost=true;effect=\'special\';}\n else if(total>=12&&fighterNavigatorActive(n,d))',1),'retain EA navigator loss and main individual disable'
    if p=='shared/fighter-ballistic.mjs' and 'navigatorGuidanceAvailable' in o and 'fighterAmmoRemainingThisTurn' in t and o.startswith('import '):
        return o.replace('fighterOperationalStats,survivingFighter}', 'fighterOperationalStats,survivingFighter,fighterNavigatorActive}',1)+"import {fighterAmmoRemainingThisTurn} from './fighter-ammo-cadence.mjs';\n",'retain both navigator contracts and launch cadence'
    if p=='shared/fighter-ballistic.mjs' and 'const slots=' in o and 'fighterAmmoRemainingThisTurn' in t:
        return o.splitlines()[0]+'\n'+t.splitlines()[1]+'\n','retain source ammo profile and cadence'
    if p=='shared/fighter-ballistic.mjs' and 'navigatorAvailable:' in o and 'lineOfSight' in t:
        return o.replace('target:t,blockingHexes:[]','target:t,units').replace('capacity:slots.length*p.launchRate','capacity:p.launchIntervalTurns>1?stored:slots.length*p.launchRate'),'retain enormous LOS, cadence and navigator declaration'
    if p=='shared/fighter-ballistic.mjs' and 'const x=n.fighters.find' in o and 'fighterAmmoRemainingThisTurn' in t:
        return t.replace('fighterFlightData(n.flightType)','data'),'retain cadence and active fighter'
    if p=='shared/fighter-ballistic.mjs' and 'export function lightTorpedoGuidance' in o and 'blockingHexes' in t:
        return o.replace('source,target,turn){','source,target,turn,{blockingHexes=[]}={}){').replace('navigatorGuidesTarget(source,','fighterNavigatorActive(source)||navigatorGuidesTarget(source,').replace('blockingHexes:[]','blockingHexes'),'retain blocked LOS, EA declared navigation and main optional navigator'
    if p=='shared/fighter-hangar.mjs' and 'carrierAmmunitionStock' in t and o.startswith('import '):
        return t,'use main typed stock interface'
    if p=='shared/fighter-hangar.mjs' and 'const ammoStocks=' in o and 'carrierAmmunitionStocks' in t:
        return t,'use canonical typed stock adapter for all factions'
    if p=='shared/fighter-hangar.mjs' and 'const ammunition=reloadAmmo' in o and 'weaponId===id' in t:
        return t,'validate typed reserve independently'
    if p=='shared/fighter-hangar.mjs' and 'reloadFighterAmmunition(f,p' in o and 'setCarrierAmmunitionStock' in t:
        return t,'use typed stock debit'
    if p=='shared/fleet-setup.mjs' and 'equipPurchasedFighterAmmunition' in o and 'fighterReserveProfiles' in t:
        # Keep main purchase contract for all existing factions. EA retains its
        # source-specific full loads, dummy rounds, Y missiles and navigator option.
        start=t.index('export function fighterPurchase')
        a=t[:start]+t[start:].replace('ammo={}){','ammo={}, {preview=false}={}){',1)
        a=a.replace(" if(!ammo||typeof ammo", """ if(ship?.faction==='Earth Alliance'){
  if(!ammo||typeof ammo!=='object'||Array.isArray(ammo)||Object.keys(ammo).some(k=>!['loadedPerFighter','reserve','navigator','dummyPerFighter','yLoadedPerFighter','yReserve'].includes(k)))throw new RangeError('Invalid fighter ammunition selection');
 }
 if(ship?.faction!=='Earth Alliance'){
 if(!ammo||typeof ammo""",1)
        # Scope main locals in an independent closure; shared flight allocation follows both.
        a=a.replace(" if(ship?.faction!=='Earth Alliance'){\n if(!ammo", " const prepareMain=()=>{\n if(!ammo",1)
        a=a.replace(' const finish=(count,points,flights)=>{',' return (count,points,flights)=>{',1)
        a=a.rstrip()+'\n };\n'
        ea_finish=o[o.index(' const finish='):]
        ea_finish=ea_finish.replace(' const finish=',' const finish=ship?.faction!==\'Earth Alliance\'?prepareMain():',1)
        return a+ea_finish,'retain existing typed purchases and EA-specific options'
    if p=='src/BallisticActions.jsx' and ('Launch before movement' in o or 't.missileChoices' in o):
        return o.replace("m.independent?' Shot'+(n===1?'':'s'):' Torpedo'+(n===1?'':'es')","m.independent?' Shot'+(n===1?'':'s'):m.magazineCapacity!==undefined?' Missile'+(n===1?'':'s'):' Torpedo'+(n===1?'':'es')"),'retain variable warhead controls and finite rack label'
    if p=='src/FighterActions.jsx' and 'Independent Rear Gun' in o and 'enormousBlockingHexes' in t:
        return o.replace('{weaponId}):fighterShipPreview(f,t,{turn,weaponId})','{weaponId,blockingHexes:enormousBlockingHexes(detail.ships)}):fighterShipPreview(f,t,{turn,weaponId,blockingHexes:enormousBlockingHexes(detail.ships)})').replace('{gun,turn});','{gun,turn,blockingHexes:enormousBlockingHexes(detail.ships)});').replace("{armedShuttleProfile(f).weapon.name??'Light Fusion Cannon'} {gun}","{armedShuttleProfile(f).weapon.name??'Light Fusion Cannon'} {armedShuttleProfile(f).weapon.linked?'(2 Linked)':gun}"),'retain multi-gun EA orders, LOS and linked guns'
    if p=='src/FleetSetup.jsx' and 'x.public_state.missileLoadout' in o and 'x.public_state.satelliteControl' in t:
        return t.replace('...(x.public_state.fighterAmmo?{fighterAmmo:x.public_state.fighterAmmo}:{}),','...(x.public_state.fighterAmmo?{fighterAmmo:x.public_state.fighterAmmo}:{}),...(x.public_state.missileLoadout?{missileLoadout:x.public_state.missileLoadout}:{}),'),'retain saved missile loadout and station setup fields'
    if p=='src/FleetSetup.jsx' and '<div className="fleet-columns">' in o and 'removeFleetPurchase' in t:
        ea_controls=o[o.index('{navigatorAvailable(x)'):o.index('{combatFlyerCapacity(configured(x))')]
        begin=t.index('{fighterOptionsForCarrier(configured(x)).filter(f=>f.ammunitionWeapon')
        end=t.index('{combatFlyerCapacity(configured(x))',begin)
        a=t[:begin]+"{configured(x)?.faction==='Earth Alliance'?<>"+ea_controls+"</>:<>"+t[begin:end]+"</>}"+t[end:]
        return a.replace('<BoardingPurchases ship=', '<MissileLoadoutPurchases ship={configured(x)} loadout={x.missileLoadout} onChange={missileLoadout=>setEntries(old=>old.map((a,j)=>j===i?{...a,missileLoadout}:a))}/><BoardingPurchases ship=',1),'retain main fleet groups/station controls, add EA ammo and missile purchases'
    if p=='src/PowerActions.jsx' and 'const maxEW=' in o and 'baseSectionPowerDemand' in t:
        a=o.splitlines();z=t.splitlines()
        # Retain source-specific power and array mode UX, main station budget & thrust checks.
        a[0]=a[0].replace("inactive.includes('sensors')","inactive.includes(sensorSystem(hull)?.id??'sensors')")
        a[1]=z[1]
        a[2]=z[2]
        main_table=z[-1].split('{budget?.baseNetwork&&',1)[1].split('{budgetError&&',1)[0]
        a[-1]=a[-1].replace('{budgetError&&','{budget?.baseNetwork&&'+main_table+'{budgetError&&',1)
        return '\n'.join(a)+'\n','retain station network table, LCV thrust checks and EA sensor/interface'
    if p=='src/PowerActions.jsx' and 'MissileTransfers hull=' in o and 'isStarbase' in t:
        # Both independently inserted controls at the same location.
        return o.replace('tractorPower+sustainedPower>available}', 'tractorPower+sustainedPower>available||isStarbase(hull)&&!!budgetError}'),'retain station budget guard and missile transfer controls'
    if p=='src/WeaponActions.jsx' and 'weaponForMode(card,mode)' in o and 'enormousBlockingHexes' in t:
        return o.replace('mountId:m.id,mode:mode,sameHexPrevious','mountId:m.id,mode:mode,blockingHexes:enormousBlockingHexes(detail.ships),sameHexPrevious'),'retain mode-specific cards and LOS'
    if p=='src/WeaponActions.jsx' and 'card.armingTurns' in o and 'calledOptions' in t:
        return t.replace('sustained.armed}/{w.armingTurns','sustained.armed}/{card.armingTurns'),'retain main called shots and mode-specific arming'
    if p=='worker/staging-routes.mjs' and 'missileLoadout' in o and 'baseRotation' in t:
        return t.replace('shipDataRevision:getBuiltinShip(x.catalogId).dataRevision,fighterFlights:x.fighterFlights,','shipDataRevision:getBuiltinShip(x.catalogId).dataRevision,fighterFlights:x.fighterFlights,...(x.missileLoadout?{missileLoadout:x.missileLoadout}:{}),',1).replace('fleets:fleetTotals(fleet,members)}','fleets:fleetTotals(fleet,members).map(f=>({...f,ships:f.ships.map(({missileLoadout,...ship})=>ship)}))}',1),'retain station configuration and private missile loadouts'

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
        elif p=='shared/missile-magazine-tracks.mjs':
            updated=source(MAIN,p)
            updated="import {SHIP_MISSILE_RACKS} from './ship-missile-technology.mjs';\n"+updated
            updated=updated.replace('const tracks=hull?.missileMagazines;', 'const tracks=canonicalMagazineTracks(hull);',1)
            updated=updated.replace("const expected=(hull.weaponMounts??[]).filter(m=>shipBallisticProfile(m.weaponId)?.magazine);","const expected=[...(hull.weaponMounts??[]).filter(m=>shipBallisticProfile(m.weaponId)?.magazine),...(hull.scs?.systems??[]).filter(s=>s.kind==='reload-rack').map(s=>({id:s.id,weaponId:s.kind}))];")
            updated=updated.replace('p=shipBallisticProfile(m?.weaponId);','p=SHIP_MISSILE_RACKS[m?.weaponId]??shipBallisticProfile(m?.weaponId);')
            updated=updated.replace('(hull?.missileMagazines??[]).flatMap','(canonicalMagazineTracks(hull)??[]).flatMap')
            updated=updated.replace("if(tracks===undefined)return (hull?.weaponMounts??[]).some(m=>shipBallisticProfile(m.weaponId)?.magazine)?","if(tracks===undefined)return ((hull?.weaponMounts??[]).some(m=>shipBallisticProfile(m.weaponId)?.magazine)||(hull?.scs?.systems??[]).some(s=>s.kind==='reload-rack'))?")
            updated+="""\n// Read old EA source-backed records without changing acceptance fingerprints.
function canonicalMagazineTracks(hull){
 if(hull?.missileMagazines!==undefined)return hull.missileMagazines;
 const old=hull?.sourceMechanics?.find(r=>['class-s-missile-magazine','ship-missile-magazines'].includes(r.id))?.printedData?.magazines;
 return Array.isArray(old)?old.map(t=>({...t,rectangles:t.damageBoxes})):old;
}
export const magazineTracks=hull=>(canonicalMagazineTracks(hull)??[]).map(t=>({...t,damageBoxes:t.rectangles}));
export const validMagazineTracks=hull=>validateMissileMagazineTracks(hull).length===0;
export const magazineTrackMarkers=(hull,ownTrial)=>missileMagazineMarkers(hull,ownTrial?.ballisticLaunchers).filter(b=>b.marked).map(({marked,remaining,capacity,...b})=>b);
"""
            row['resolutions'].append('canonical magazine validation with read-only EA legacy adapter')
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

# Cross-file adaptations after all original conflict markers have been resolved.
if not git('diff','--name-only','--diff-filter=U').strip():
    def edit(p,fn):
        path=pathlib.Path(p); old=path.read_text(); new=fn(old)
        if old!=new:
            path.write_text(new);subprocess.run(['git','add','--',p],check=True)
    def routes(t):
        # Keep delegated route checks. Class-LH is not an executable profile.
        extra=",".join("route('%s','%s')"%(id,domain) for id,domain in [
            ('class-so-missile-rack','ship'),('class-r-missile-rack','ship'),('class-l-missile-rack','ship'),('class-b-missile-rack','ship'),('class-a-missile-rack','ship'),('basic-fighter-missile','fighter'),('y-fighter-missile','fighter')])
        return t.replace("route('light-ion-torpedo','fighter')],","route('light-ion-torpedo','fighter'),"+extra+"],").replace("Class-S basic missiles on Dag’Kur only; specialist warheads and other racks need source review.","Reviewed EA rack and ammunition routes; Class-LH remains staged.")
    edit('shared/weapon-behaviours.mjs',routes)
    def stock(t):
        # Existing EA saves use scalar basic and Y pools. Current main uses keyed
        # stocks for other factions. Determine legacy ownership by the actual hull ID.
        t=t.replace("export function carrierAmmunitionStocks(trial){return {...(trial.ammunitionReserve!==undefined?{'light-ballistic-torpedo':trial.ammunitionReserve}:{}),...trial.ammunitionReserves};}","""const legacyStockId=trial=>trial.libraryId?.startsWith('earth-')?'basic-fighter-missile':'light-ballistic-torpedo';
export function carrierAmmunitionStocks(trial){return {...(trial.ammunitionReserve!==undefined?{[legacyStockId(trial)]:trial.ammunitionReserve}:{}),...(trial.yMissileReserve!==undefined?{'y-fighter-missile':trial.yMissileReserve}:{}),...trial.ammunitionReserves};}""")
        return t.replace("if(id==='light-ballistic-torpedo'&&trial.ammunitionReserve!==undefined","if(id==='y-fighter-missile'&&trial.yMissileReserve!==undefined&&!Object.hasOwn(trial.ammunitionReserves??{},id))trial.yMissileReserve=stock;else if(id===legacyStockId(trial)&&trial.ammunitionReserve!==undefined")
    edit('shared/fighter-ammunition.mjs',stock)
    edit('shared/ballistic-flash.mjs',lambda t:t.replace('states,turn,die){','states,turn,die,baseSectionLedger={}){').replace('turn,journal,incoming:', 'turn,journal,baseSectionLedger,incoming:'))
    # The starbase sensor network already resolves local sensor loss; avoid a second generic array interpretation.
    edit('shared/sensor-arrays.mjs',lambda t:"import {isStarbase} from './starbase-rules.mjs';\n"+t.replace('export const hasMultipleSensors=hull=>','export const hasMultipleSensors=hull=>!isStarbase(hull)&&'))
    # Preserve the established normal launch range and geometry for old salvos;
    # add starbase entry/opposite section prompts for piercing missiles.
    def piercing(t):
        t="import {isStarbase,chooseBaseSection,basePiercingSections} from './starbase-rules.mjs';\n"+t
        t=t.replace('adaptiveArmour=null}={})','adaptiveArmour=null,baseSectionLedger={},turn=attack.salvo.turn??1}={})',1)
        t=t.replace('let current=structuredClone(state);','let current=structuredClone(state),ledger=structuredClone(baseSectionLedger);',1)
        t=t.replace('complete:!pending,pending});','complete:!pending,pending,baseSectionLedger:ledger});',1)
        t=t.replace("const sideChoice=automaticSide??choices[-1]?.sideChoice??null;\n const sections=piercingSections(state.libraryId,incoming,sideChoice);","""let sideChoice=automaticSide??choices[-1]?.sideChoice??null,opposite;
 if(isStarbase(hull)){
  const picked=chooseBaseSection({hull,bearing:relative,attackerId:s.sourceId,targetId:s.targetId,turn,ledger,selection:choices[-1]?.sideChoice,allowDifferentBearing:true});
  if(picked.requiresChoice)return ask('hitChart',picked.choices,-1);
  sideChoice=picked.section;ledger=picked.ledger;
  const result=basePiercingSections(hull,sideChoice,choices[-2]?.sideChoice);
  if(result.requiresChoice)return ask('hitChart',result.choices,-2);
  opposite=result.sections.at(-1);
 }
 const sections=piercingSections(state.libraryId,incoming,sideChoice,opposite);""")
        t=t.replace('incoming,sideChoice,extras);','incoming,sideChoice,extras,opposite);')
        return t.replace('forcedChart:part.chart});','forcedChart:part.chart,baseBearing:relative});')
    edit('shared/ballistic-piercing.mjs',piercing)


    # Git independently carried the same exact import in another hunk.
    def dedup_imports(t):
        seen=set(); out=[]
        for line in t.splitlines(keepends=True):
            if line.startswith('import ') and line.rstrip().endswith(';'):
                if line.strip() in seen:continue
                seen.add(line.strip())
            out.append(line)
        return ''.join(out)
    for p in git('diff','--cached','--name-only','--diff-filter=ACM').splitlines():
        if p.endswith(('.mjs','.js','.jsx')):edit(p,dedup_imports)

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
