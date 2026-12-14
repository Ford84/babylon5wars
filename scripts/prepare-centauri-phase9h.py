#!/usr/bin/env python3
"""Exact source-only Phase 9H geometry and disabled profiles; never register hulls."""
import hashlib, importlib.util, json, math, pathlib, sys, zipfile
import fitz
import xml.etree.ElementTree as ET
ROOT=pathlib.Path(__file__).resolve().parents[1]
# Each system: id, kind, region, armour, physical groups, optional printed ratings.
# Each mount: mount number, weapon card, region, armour, groups, source wedge and quantised endpoints.
P='particle-projector'; L='light-particle-beam'; T='twin-array'; M='matter-cannon'; D='mass-driver'
def S(id,kind,section,armour,groups,**extra):return dict(id=id,kind=kind,section=section,armour=armour,groups=groups,**extra)
def W(n,card,section,armour,groups,arc):return S('weapon_'+str(n),'weapon',section,armour,groups,mountNumber=n,weaponId=card,arcEvidence=arc)
def ST(section,armour,g):return S(section+'_structure','structure',section,armour,[g])
def TH(id,section,armour,g,rating,thrust=None):return S(id,'thruster',section,armour,g,iconValue=rating,thrustSection=thrust or section)
def CORE(engine,sensor,command,reactor,hangar):
 return [S('engine','engine','primary',engine[0],engine[1],iconValue=engine[2]),S('sensors','sensor','primary',sensor[0],sensor[1],iconValue=sensor[2],powerRequired=sensor[3]),S('command','command','primary',command[0],command[1]),S('reactor','reactor','primary',reactor[0],reactor[1]),S('hangar','hangar','primary',hangar[0],hangar[1],iconValue=hangar[2])]
def chart(*rows):return [list(x) for x in rows]
def c(rows):return chart(*rows)
def H(key,name,member,digest,revision,year,points,cls,ram,defence,init,extra,eff,turn,delay,accel,pivot,roll,systems,charts,craft,sourceNotes,bonus=None,variant=None):
 return dict(key=key,name=name,archiveMember=member,sha256=digest,revision=revision,year=year,combatPoints=points,shipClass=cls,rammingFactor=ram,defence=[defence,defence],initiativeBonus=init,extraPower=extra,engineEfficiency=eff,turnCostRatio=turn,turnDelayRatio=delay,accelerationCost=accel,pivotCost=[pivot,pivot],rollCost=[roll,roll],jumpDelay=None,systems=systems,charts=charts,craft=craft,sourceNotes=sourceNotes,minesweeperBonus=bonus,variant=variant)
def craft(kind,groups,thrust,armour,defence,bonus=None):return dict(kind=kind,groups=groups,thrust=thrust,armour=armour,defence=defence,offensiveBonus=bonus)
Ssystems=[W(1,M,'forward',4,[5],[946,240,0]),W(2,M,'forward',4,[8],[913,240,0]),W(3,M,'forward',4,[3],[980,0,120]),W(4,M,'forward',4,[7],[1009,0,120]),W(5,T,'forward',3,[1],[1057,240,120]),W(6,T,'aft',4,[23],[1309,120,0]),W(7,T,'aft',4,[24],[1318,0,240]),ST('forward',5,6),ST('primary',6,11),ST('aft',5,25),TH('retro_port','forward',4,[10],3),TH('retro_starboard','forward',4,[9],3),TH('port_thrust','primary',4,[16,17,18],4,'port'),TH('starboard_thrust','primary',4,[15],4,'starboard'),TH('main_inner_port','aft',4,[26],2),TH('main_inner_starboard','aft',4,[27],2),TH('main_outer_port','aft',4,[28],2),TH('main_outer_starboard','aft',4,[29],2)]+CORE((6,[13],8),(6,[14],8,5),(6,[12]),(6,[19,20,22]),(6,[21],1))
Lsystems=[W(1,L,'forward',2,[6],[760,240,120]),W(2,L,'forward',2,[7],[760,240,120]),W(3,P,'forward',2,[11],[769,240,60]),W(4,P,'forward',2,[12],[751,270,90]),W(5,P,'forward',2,[13],[778,300,120]),W(6,L,'aft',2,[25],[938,120,0]),W(7,L,'aft',2,[26],[957,0,240]),ST('forward',5,8),ST('primary',5,19),ST('aft',4,24),TH('retro_port','forward',4,[9],3),TH('retro_starboard','forward',4,[10],3),TH('port_thrust','primary',4,[17],5,'port'),TH('starboard_thrust','primary',4,[18],5,'starboard'),TH('main_port','aft',2,[27],3),TH('main_centre','aft',2,[28],3),TH('main_starboard','aft',2,[29],3)]+CORE((5,[16],9),(5,[21,23],6,4),(6,[15]),(5,[20,22]),(4,[14],2))
Tsystems=[W(1,D,'port',2,[7],None),W(2,D,'starboard',2,[8],None),W(3,L,'forward',2,[2],[1014,270,90]),W(4,L,'forward',2,[3],[996,270,90]),W(5,L,'port',2,[15],[1158,180,0]),W(6,L,'starboard',2,[16],[1149,0,180]),W(7,L,'aft',2,[26],[1277,120,240]),ST('forward',4,4),ST('primary',5,12),ST('aft',4,21),ST('port',4,19),ST('starboard',4,20),TH('retro_port','forward',3,[5],3),TH('retro_starboard','forward',3,[6],3),TH('port_thrust','port',4,[14],4),TH('starboard_thrust','starboard',4,[13],4),TH('main_outer_port','aft',3,[22],2),TH('main_inner_port','aft',3,[23],2),TH('main_inner_starboard','aft',3,[24],2),TH('main_outer_starboard','aft',3,[25],2)]+CORE((5,[9],8),(5,[11],6,3),(5,[17]),(5,[18]),(4,[10],1))
PROFILES=[
 H('seltat','Centauri Seltat Minesweeper','Showdowns-5/centauri seltat minesweeper.pdf','02cdcce36f794a94ebc9cf4ec091dbba9ec561e18bd8455cc25528d6ddfc7f75','Version 1: 2E/S5',2134,550,'heavy_combat',160,14,6,6,[4,1],[2,3],[1,1],3,3,3,Ssystems,{
 'forward':c([(1,4,'retro_thrust'),(5,9,M),(10,11,T),(12,18,'forward_structure'),(19,20,'primary')]),'aft':c([(1,4,'main_thrust'),(5,8,T),(9,18,'aft_structure'),(19,20,'primary')]),'primary':c([(1,8,'primary_structure'),(9,10,'side_thrust'),(11,13,'sensors'),(14,16,'engine'),(17,17,'hangar'),(18,19,'reactor'),(20,20,'command')])},[craft('minesweeping-shuttle',[2,4],4,0,[8,10],4)],['Minesweeper Bonus +4','Kutai Variant (Uncommon)'],4,{'parent':'centauri-kutai-v2-2e-sf','deployment':'Uncommon'}),
 H('leevan','Centauri Leevan Mine Sweeper','Wars of the Centauri Republic/centauri leevan mine sweeper.pdf','df6fedc0612ebb5e8ad59b55c4e01da2bcd152af5e24d6a7f09008e161e2c0ce','Version 3: 2E/WCR',1970,340,'heavy_combat',160,13,6,0,[3,1],[2,3],[2,3],2,3,2,Lsystems,{
 'forward':c([(1,5,'retro_thrust'),(6,8,P),(9,10,L),(11,18,'forward_structure'),(19,20,'primary')]),'aft':c([(1,7,'main_thrust'),(8,9,L),(10,18,'aft_structure'),(19,20,'primary')]),'primary':c([(1,9,'primary_structure'),(10,12,'side_thrust'),(13,14,'sensors'),(15,16,'engine'),(17,17,'hangar'),(18,19,'reactor'),(20,20,'command')])},[craft('ordinary-shuttle',[1,2],3,0,[10,11]),craft('minesweeping-shuttle',[3,4,5],3,2,[10,11],4)],['Minesweeper Bonus +3','Navask Variant (Uncommon)'],3,{'parent':'centauri-navask-v2-2e-wcr','deployment':'Uncommon'}),
 H('tavor','Centauri Tavor Siege Vessel','Wars of the Centauri Republic/centauri tavor siege vessel.pdf','123330705b271b7f8ca47794e94e58fd1e2dd21b1cddb5ad9bb234718a924040','Version 3: 2E/WCR',2005,700,'capital',250,18,-4,0,[3,1],[1,1],[4,3],4,4,4,Tsystems,{
 'forward':c([(1,5,'retro_thrust'),(6,9,D),(10,11,L),(12,18,'forward_structure'),(19,20,'primary')]),'side':c([(1,4,'side_thrust'),(5,8,D),(9,9,L),(10,18,'side_structure'),(19,20,'primary')]),'aft':c([(1,10,'main_thrust'),(11,11,L),(12,18,'aft_structure'),(19,20,'primary')]),'primary':c([(1,10,'primary_structure'),(11,13,'sensors'),(14,16,'engine'),(17,17,'hangar'),(18,19,'reactor'),(20,20,'command')])},[craft('ordinary-shuttle',[1],3,0,[10,11])],['Mass Driver special: Targets immobile, enormous units, bases, or planets only; launching ship must be speed zero. No separate shaded firing wedges printed for mounts 1–2.'])]
EXPECTED={'seltat':(29,340,320,20),'leevan':(29,341,296,45),'tavor':(26,408,399,9)}
def need(ok,msg):
 if not ok:raise ValueError(msg)
def groups(page):
 cells=[]
 for d in page.get_drawings():
  for it in d['items']:
   if it[0] not in ('qu','re'):continue
   r=it[1].rect if it[0]=='qu' else it[1]
   if abs(r.width-6.75)>.06 or abs(r.height-6.75)>.06:continue
   a=tuple(round(v,4) for v in r)
   if not any(max(abs(x-y) for x,y in zip(a,b))<.025 for b in cells):cells.append(a)
 cells.sort(key=lambda r:(r[1],r[0]));out=[]
 while cells:
  g=[cells.pop(0)]
  for a in g:
   for b in cells[:]:
    if (abs(a[0]-b[0])<.05 and abs(abs(a[1]-b[1])-6.75)<.06) or (abs(a[1]-b[1])<.05 and abs(abs(a[0]-b[0])-6.75)<.06):g.append(b);cells.remove(b)
  out.append(sorted(g,key=lambda a:(a[1],a[0])))
 return out
def verify_arc(drawings,arc):
 if arc is None:return None
 seq,a,b=arc;d=drawings[seq];it=d['items'];need(d['fill'] is not None and it[0][0]=='l' and it[-1][0]=='l','Missing wedge')
 centre=it[0][1];need(abs(centre-it[-1][-1])<.1,'Open wedge')
 def bearing(p):return math.degrees(math.atan2(p.x-centre.x,centre.y-p.y))%360
 def dist(x,y):return abs((x-y+180)%360-180)
 raw=[bearing(it[0][2]),bearing(it[-1][1])];need((dist(a,raw[0])<9 and dist(b,raw[1])<9) or (dist(b,raw[0])<9 and dist(a,raw[1])<9),'Wrong boundaries')
 for x in it[1:-1]:
  need(x[0]=='c','Non-curve wedge');mid=x[1]*.125+x[2]*.375+x[3]*.375+x[4]*.125;need((bearing(mid)-a)%360<(b-a)%360+1,'Wrong interior')
 return dict(sourcePathSequence=seq,start=a,end=b,coverageDegrees=(b-a)%360,rawEndpointBearings=[round(x,4) for x in raw],verified=True)
def build(h,data):
 need(hashlib.sha256(data).hexdigest()==h['sha256'],'Original PDF mismatch');d=fitz.open(stream=data,filetype='pdf');need(len(d)==1 and tuple(d[0].rect)==(0,0,612,792),'Unexpected original page');p=d[0];g=groups(p);exp=EXPECTED[h['key']];need((len(g),sum(map(len,g)))==exp[:2],'Unexpected cell groups')
 used=[];drawings={x['seqno']:x for x in p.get_drawings()};systems=[];crafts=[]
 def take(ids):
  for i in ids:need(1<=i<=len(g) and i not in used,'Duplicate group');used.append(i)
  return sorted([r for i in ids for r in g[i-1]],key=lambda a:(a[1],a[0]))
 for s in h['systems']:
  r=take(s['groups']);q=dict(s,boxes=len(r),damageBoxes=[dict(id=s['id']+':'+str(i+1),rect=x) for i,x in enumerate(r)])
  if s['kind']=='weapon':q['arc']=verify_arc(drawings,s['arcEvidence'])
  systems.append(q)
 for c in h['craft']:
  tracks=[take([i]) for i in c['groups']];crafts.append(dict(c,tracks=tracks,damageBoxesPerCraft=[len(x) for x in tracks]))
 need(len(used)==len(g),'Unowned source groups');need(sum(s['boxes'] for s in systems)==exp[2] and sum(len(x) for c in crafts for x in c['tracks'])==exp[3],'Hull or shuttle total mismatch')
 for sec,chart in h['charts'].items():need([i for a,b,_ in chart for i in range(a,b+1)]==list(range(1,21)),sec+' incomplete')
 return dict(h,systems=systems,craft=crafts,sourceCells=exp[1],hullCells=exp[2],shuttleCells=exp[3],selectable=False,automaticCombatReady=False,registrationAllowed=False,status='source-only-specialist-mechanics-pending')
def main(archive,out):
 out.mkdir(parents=True,exist_ok=False)
 spec=importlib.util.spec_from_file_location('scs',ROOT/'scripts/import-scs.py');scs=importlib.util.module_from_spec(spec);spec.loader.exec_module(scs)
 # Tavor's printed italic special note uses the existing bundled exact face.
 scs.OUTLINE_FONTS.setdefault('City Medium Italic',('City MediumItalic.ttf','CityMediumItalic'))
 with zipfile.ZipFile(archive) as z:
  for h in PROFILES:
   data=z.read(h['archiveMember']);record=build(h,data);dest=out/h['key'];dest.mkdir();(dest/'source-evidence.json').write_text(json.dumps(record,indent=2)+'\n')
   live,report=scs.convert_bytes(data)
   # The converter selects the dedicated italic family; its own outlines already
   # encode the slant, so do not request a second synthetic italic transformation.
   root=ET.fromstring(live)
   for el in root.iter('{http://www.w3.org/2000/svg}text'):
    if el.get('font-family')=='City Medium Italic':
     need(el.get('font-style')=='italic','Unexpected italic mapping');el.set('font-style','normal')
   live=ET.tostring(root,encoding='utf-8',xml_declaration=True)
   (dest/'live.svg').write_bytes(live);static,outline=scs.outline_positioned_text(live,ROOT/'public/fonts');(dest/'schematic.svg').write_bytes(static);(dest/'artwork-report.json').write_text(json.dumps(dict(conversion=report,outline=outline,visualAcceptance='pending-browser-review'),indent=2)+'\n')
   print(h['key'],record['hullCells'],record['shuttleCells'],sum(x['kind']=='weapon' for x in record['systems']))
if __name__=='__main__':main(pathlib.Path(sys.argv[1]),pathlib.Path(sys.argv[2]))
