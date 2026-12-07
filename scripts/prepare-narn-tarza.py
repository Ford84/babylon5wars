"""Transpose the original Tarza FCS. No manual redraw, no playable approval."""
import fitz, hashlib, json, pathlib, zipfile, sys, subprocess
archive=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
root=pathlib.Path(__file__).resolve().parents[1]
sha=lambda x:hashlib.sha256(x).hexdigest()
assert sha(archive.read_bytes())=='38672c06b17d21469c37092f9b9775d2ec2fbd5b70249b65053b364267efd3e6'
member='Narn (official)/Ships of the Fleet/narn tarza torpedo fighters.pdf'
digest='e14e3fe3809de74f9db35e1e84aabefed4cb09ad3b721f3dec7eb41191dda3cc'
with zipfile.ZipFile(archive) as z:pdf=z.read(member)
assert sha(pdf)==digest
(out/'source.pdf').write_bytes(pdf)
with fitz.open(stream=pdf,filetype='pdf') as doc:
 assert len(doc)==1 and tuple(doc[0].rect)==(0,0,612,792) and doc[0].rotation==0
 page=doc[0];txt=page.get_text();(out/'source-text.txt').write_text(txt)
 for expected in ['Narn Tarza Torpedo Fighters','Gorith Variant (Rare)','Version 2: 2E/SF','Class: Medium Fighters','In Service: 2255','Point Value: 45 each','Ramming Factor: 18','Jinking Limit: 8 Levels','Fwd/Aft Defense: 7','Stb/Port Defense: 9','Free Thrust: 9','Offensive Bonus: +5','Initiative Bonus: +18','Turn Delay: 0','Accel/Decel Cost: 1 Thrust','Pivot Cost: 1 Thrust','Roll Cost: 1 Thrust','Number of Guns: 2 (Linked)','Damage: 1d6+3','Range Penalty: -2 per hex','Light Ion Torpedo','Damage: 10','Max Range: 20 hexes','Ammunition: 4 per fighter','Cost: 8 points each','Cost: 10 Combat Points','Initiative Bonus: +1','Torpedo guidance ability']:
  assert expected in txt,expected
 def squares(size):
  return {tuple(round(v,4) for v in d['rect']) for d in page.get_drawings() if d.get('fill') and min(d['fill'])>=.95 and abs(d['rect'].width-size)<.035 and abs(d['rect'].height-size)<.035}
 cells=squares(9);notes=squares(6.75);assert len(cells)==576 and len(notes)==32
 used=set();used_notes=set();flights=[]
 for row,top in enumerate([251.75,384,516.75,649.5]):
  for col in range(2):
   y=top-col;x=101.2503+col*290.25
   def locate(x,y):
    found=[r for r in cells if abs(r[0]-x)<.04 and abs(r[1]-y)<.04]
    assert len(found)==1,(row,col,x,y,found)
    r=found[0];assert r not in used;used.add(r);return list(r)
   fighters=[]
   for slot in range(1,7):
    fx=x+36*(slot-1)
    track=[locate(fx,y)]+[locate(fx+dx,y+dy) for dy in (9,18,27) for dx in (-9,0,9)]
    fighters.append(dict(slot=slot,damageBoxes=track,droppedOut=locate(fx,y+49.5),destroyed=locate(fx,y+60.75)))
   ny=[350.5,482.5,615.25,748][row];nx=274.5001+288*col
   ns=sorted(r for r in notes if abs(r[1]-ny)<.04 and nx-.04<=r[0]<=nx+20.25+.04)
   assert len(ns)==4;used_notes.update(ns)
   flights.append(dict(flight=2*row+col+1,fighters=fighters,printedNoteBoxes=[list(r) for r in ns]))
 assert used==cells and used_notes==notes
data=dict(id='narn-tarza-v2-2e-sf',name='Tarza Torpedo Fighter',faction='Narn Regime',**{'class':'medium fighter'},serviceYear=2255,fighterCount=6,flightsPerPrintedSheet=8,combatPoints=45,fullFlightCombatPoints=270,rammingFactor=18,structureBoxes=10,jinkingLimit=8,freeThrust=9,initiativeBonus=18,offensiveBonus=5,defence=dict(forward=7,aft=7,port=9,starboard=9),armour=dict(forward=2,aft=2,port=2,starboard=2),turnCostDivisor=3,turnDelay=0,accelerationCost=1,decelerationCost=1,pivotCost=1,rollCost=1,weapon=dict(id='fighter-light-particle-beam',guns=2,linked=True,firingArc='standard-fighter-forward'),ammunitionWeapon=dict(id='light-ion-torpedo',capacity=4,launchRate=1,reloadRate=1,points=8,range=20,fixedDamage=10,missileAttackBonus=0),optionalNavigator=dict(combatPointsEach=10,initiativeBonus=1,allFightersRequired=True,requiresLineOfSight=True,removesGuidanceArcRestriction=True,removesOtherFireRestriction=True),variantOf='narn-gorith-v2-2e-sf',deployment='Rare',flightLevelCombat=[dict(relative=r,fraction=f) for r,f in [('5 or more above','0'),('3–4 above','1/6'),('1–2 above','1/3'),('0–2 below','1/2'),('3–4 below','2/3'),('5–6 below','5/6'),('7 or more below','all')]],source=dict(publication='Agents of Gaming — Ships of the Fleet',revision='2: 2E/SF',page=1,archiveMember=member,sha256=digest,classification='official-aog'),scsImage='/images/narn-tarza-v2-schematic.svg',selectable=False,modelDeferred=True,verification=dict(sourceReviewed=True,readyForCombat=False,blockedBy=['Narn-specific purchased ammunition and carrier reserve/reload routing (currently Razarik-only fleet purchase)','Optional navigator purchase, flight initiative, guidance and critical handling','Verify end-to-end Light Ion Torpedo launch/impact, range interpretation and defensive fire; no inherent +3']),sourceMechanics=[dict(id='tarza-ammunition',kind='mechanic',description='Four separately purchased light ion torpedoes per fighter, one launch and one reload per fighter per turn; finite stock and individual resolution without built-in +3.',sourceReference='Tarza v2 2E/SF p.1; Compendium Light Ion Torpedo; Kitchen Sink 6.4, 8.11.6.2'),dict(id='tarza-navigator',kind='mechanic',description='Optional navigator 10 CP per fighter; every fighter in flight must buy one for benefit; +1 initiative, removes guidance arc and normal-fire restrictions but retains LOS. Announce presence; navigator criticals require support.',sourceReference='Tarza v2 2E/SF p.1; Kitchen Sink 6.4.1, 7.5')])
(out/'fighter.json').write_text(json.dumps(data,indent=2)+'\n')
(out/'source-geometry.json').write_text(json.dumps(dict(sourceSha256=digest,viewBox=[0,0,612,792],flights=flights),indent=2)+'\n')
subprocess.run([sys.executable,str(root/'scripts/import-scs.py'),str(out/'source.pdf'),str(out/'narn-tarza-live.svg'),'--schematic',str(out/'narn-tarza-v2-schematic.svg'),'--report',str(out/'conversion-report.json')],check=True)
print('Tarza: 48 independent 10-box damage tracks; 96 status cells; 32 printed note cells; 608 source rectangles mapped.')
