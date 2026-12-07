"""Source-derived alternate 2217–2243 Raiders II configurations.

The PDF prints a historical inset with a two-box Light Particle Beam. The
source file remains unchanged. Replace only the numbered later pulse mounts
with translated (or rotated) copies of that exact printed icon and grid in
the historical SCS, and relabel the chart and points. All unrelated ship
geometry, cargo and hangar data come from the reviewed registered parent.
"""
import copy, hashlib, json, pathlib, re, sys, zipfile
import xml.etree.ElementTree as ET
import fitz

root=pathlib.Path(__file__).resolve().parents[1]
archive,out=map(pathlib.Path,sys.argv[1:])
svg='http://www.w3.org/2000/svg'
ET.register_namespace('',svg)
ET.register_namespace('xlink','http://www.w3.org/1999/xlink')
tag=lambda t:f'{{{svg}}}{t}'
num=lambda n:f'{n:.4f}'.rstrip('0').rstrip('.') or '0'
def read(p):return json.loads(p.read_text())
def write(p,v):p.write_text(json.dumps(v,indent=2,ensure_ascii=False)+'\n')
def sha(b):return hashlib.sha256(b).hexdigest()
def rect(r):return fitz.Rect(r)
def close(a,b):return all(abs(x-y)<.03 for x,y in zip(a,b))
def element(g,t,attrs):return ET.SubElement(g,tag(t),{k:str(v) for k,v in attrs.items()})
def box(g,r,**attrs):
 return element(g,'rect',dict(x=num(r.x0),y=num(r.y0),width=num(r.width),height=num(r.height),**attrs))
def text(g,x,y,s,size,width=None):
 a={'x':num(x),'y':num(y),'font-family':'City, Arial, sans-serif','font-size':num(size),'fill':'#231f20','font-weight':'500','{http://www.w3.org/XML/1998/namespace}space':'preserve'}
 if width is not None:a.update(textLength=num(width),lengthAdjust='spacingAndGlyphs')
 element(g,'text',a).text=s
def lines(page):
 for b in page.get_text('dict')['blocks']:
  for line in b.get('lines',[]):
   spans=line['spans']
   yield ''.join(x['text'] for x in spans).replace('\x03','').strip(),rect(line['bbox']),spans[0]['origin'],spans[0]['size']
def replace_line(g,line,s):
 old,r,(x,y),size=line
 # Use the original text bounding box and baseline to avoid disturbing rules.
 box(g,rect((r.x0-.15,r.y0-.10,r.x1+.15,r.y1+.10)),fill='white')
 text(g,x,y,s,size,r.width)
def icon_source(page,drawings):
 title,=page.search_for('Light Pulse Cannon Refit')
 choices=[a for a in drawings if a['type']=='fs' and a['fill']==(1.,1.,1.) and len(a['items'])==14 and abs(a['rect'].width-15.75)<.05 and abs(a['rect'].height-33)<.05 and a['rect'].x0>title.x0+50 and a['rect'].x1<title.x1+15 and title.y1-2<=a['rect'].y0<=title.y1+5]
 icon,=choices
 cells=sorted([a['rect'] for a in drawings if a['type']=='s' and abs(a['rect'].width-6.75)<.02 and abs(a['rect'].height-6.75)<.02 and icon['rect'].contains(a['rect'])],key=lambda a:a.y0)
 assert len(cells)==2 and abs(cells[0].x0-cells[1].x0)<.02 and abs(cells[0].y1-cells[1].y0)<.02
 assert all(i[0]=='l' for i in icon['items'])
 return icon,cells
def replace_mount(g,old,icon,cells,drawings,other_boxes):
 old_cells=[rect(b['rect']) for b in old['damageBoxes']]
 assert len(old_cells)==4 and old['rows']==[2,2]
 assert all(any(a['type']=='s' and close(a['rect'],c) for a in drawings) for c in old_cells)
 track=rect(old_cells[0])
 for c in old_cells[1:]:track|=c
 assert abs(track.width-13.5)<.03 and abs(track.height-13.5)<.03
 # White filled original cannon body encloses the old four-cell grid.
 outlines=[a['rect'] for a in drawings if a['type']=='fs' and a['fill']==(1.,1.,1.) and 24<a['rect'].width<29 and 25<a['rect'].height<49 and a['rect'].contains(track)]
 outline,=outlines
 aft=old['section']=='aft'
 mask=rect(outline)
 # Older sheets draw the pulse barrel in detached white-filled parts.
 for a in drawings:
  q=a['rect']
  if a['type']!='fs' or a['fill']!=(1.,1.,1.) or q.x0<outline.x0-.05 or q.x1>outline.x1+.05:continue
  if (not aft and track.y0-29<=q.y0 and q.y1<=outline.y0+.1) or (aft and q.y0>=outline.y1-.1 and q.y1<=track.y1+29):mask|=q
 mask=rect((mask.x0-.65,mask.y0-.65,mask.x1+.65,mask.y1+.65))
 assert not any(mask.intersects(q) for q in other_boxes),(old['id'],mask,'overlaps unrelated damage geometry')
 box(g,mask,fill='white')
 # Translate the original alternate-icon drawing and two boxes together,
 # retaining the original mount centre. Aft guns are rotated by 180°.
 cx=(cells[0].x0+cells[0].x1)/2;cy=(cells[0].y0+cells[1].y1)/2
 tx=(track.x0+track.x1)/2;ty=(track.y0+track.y1)/2
 sign=-1 if aft else 1
 def point(p):return (tx+sign*(p.x-cx),ty+sign*(p.y-cy))
 items=icon['items'];coords=[point(items[0][1])]+[point(i[2]) for i in items]
 d='M '+' '.join(map(num,coords[0]))+' '+' '.join('L '+' '.join(map(num,p)) for p in coords[1:])+' Z'
 element(g,'path',dict(d=d,fill='white',stroke='#231f20',**{'stroke-width':num(icon['width']),'stroke-linejoin':'miter','data-historical-mount':old['id']}))
 new=[]
 for c in cells:
  x0,y0=point(c.tl);x1,y1=point(c.br)
  new.append(rect((min(x0,x1),min(y0,y1),max(x0,x1),max(y0,y1))))
 new.sort(key=lambda a:a.y0)
 for i,c in enumerate(new,1):
  box(g,c,fill='white',stroke='#231f20',**{'stroke-width':'1.5','data-historical-damage-box':f"{old['id']}:{i}"})
 return [{'id':f"{old['id']}:{i}",'rect':[round(x,4) for x in c]} for i,c in enumerate(new,1)]

specs=[
 ('narn-privateer-lkarus-v1-2e-rp2',2231,450,430,475,4),
 ('narn-privateer-tlaca-v1-2e-rp2',2226,300,280,151,2),
 ('narn-tlacran-v1-2e-rp2',2217,130,110,276,2),
 ('narn-tlos-v1-2e-rp2',2223,260,240,721,4)]
assert sha(archive.read_bytes())=='38672c06b17d21469c37092f9b9775d2ec2fbd5b70249b65053b364267efd3e6'
out.mkdir(parents=True,exist_ok=False)
with zipfile.ZipFile(archive) as z:
 for i,(parent,year,late_cp,early_cp,late_boxes,count) in enumerate(specs):
  original=read(root/'ship-imports'/parent/'ship.json')
  raw=copy.deepcopy(original);source=z.read(raw['source']['archiveMember'])
  assert sha(source)==raw['source']['sha256']==raw['damageDiagram']['sourceSha256']
  assert raw['combatPoints']==late_cp and raw['serviceYear']==year and raw['damageDiagram']['totalBoxes']==late_boxes
  assert raw['servicePeriod']=={'start':2244,'end':None}
  with fitz.open(stream=source,filetype='pdf') as doc:
   page=doc[0];assert tuple(page.rect)==(0,0,612,792) and len(doc)==1
   body=page.get_text();assert str(year)+'-2243' in body and str(early_cp)+' points.' in body
   assert 'light particle' in body.lower()
   assert all(s in body for s in ('1d10+4','+3/+3/+3','1 per turn','-2 per hex'))
   drawings=page.get_drawings();icon,cells=icon_source(page,drawings)
   g=ET.Element(tag('g'),{'id':'historical-configuration','data-source-sha256':sha(source)})
   selected=[s for s in raw['scs']['systems'] if s.get('weaponCardId')=='light-pulse-cannon']
   assert len(selected)==count
   ids={s['id'] for s in selected}
   for s in selected:
    other_boxes=[rect(b['rect']) for other in raw['scs']['systems'] if other['id']!=s['id'] for b in other['damageBoxes']]
    s['damageBoxes']=replace_mount(g,s,icon,cells,drawings,other_boxes)
    s.update(weaponCardId='light-particle-beam',boxes=2,rows=[1,1])
   for m in raw['weaponMounts']:
    if m['id'] in ids:
     assert m['weaponId']=='light-pulse-cannon' and m['damageBoxes']==4
     m.update(weaponId='light-particle-beam',damageBoxes=2)
   for w in raw['weapons']:
    if w['id']=='light-pulse-cannon':
     assert w['mounts']==count;w['id']='light-particle-beam'
   for table in raw['hitCharts'].values():
    for hit in table:
     if hit[2]=='light_pulse_cannon':hit[2]='light_particle_beam'
   for table in raw['hitLocationOverrides'].values():
    if 'light_pulse_cannon' in table:table['light_particle_beam']=table.pop('light_pulse_cannon')
   # Original source note remains intact. Adjust the points and hit labels
   # in both the editable and outlined schematic, not just the runtime cards.
   source_lines=list(lines(page));point,=[l for l in source_lines if l[0]==f'Point Value: {late_cp}']
   replace_line(g,point,f'Point Value: {early_cp}')
   labels=[l for l in source_lines if l[1].x0<120 and l[1].y0<330 and re.search(r'(?:Lt|Light) Pulse Cannon',l[0])]
   assert len(labels)==sum('light_pulse_cannon'==hit[2] for table in original['hitCharts'].values() for hit in table)
   for line in labels:replace_line(g,line,re.sub(r'(?:Lt|Light) Pulse Cannon','Lt Particle Beam',line[0]))
   note,=[l for l in source_lines if l[0]=='Light Pulse Cannon Refit']
   replace_line(g,note,'Early Configuration')
   # Keep the authentic alternate beam card. Suppress the later-only pulse
   # card's numeric stats so it cannot be mistaken for an installed weapon.
   later,=[b for b in page.get_text('blocks') if b[0]>480 and 'Light Pulse Cannon' in b[4]]
   cr=rect(later[:4]);box(g,rect((cr.x0-.2,cr.y0-.2,cr.x1+.2,cr.y1-.2)),fill='white')
   text(g,cr.x0,cr.y0+9,'Later Pulse Refit',9,min(cr.width-2,63))
   text(g,cr.x0,cr.y0+20,'Not Installed',8,49)
   text(g,cr.x0,cr.y0+30,'Before 2244',8,45)
   overlay=ET.tostring(g,encoding='unicode')
  raw['id']=parent.replace('-v1-','-early-v1-')
  raw['name']=original['name']+' (Early)'
  raw['historicalRefitOf']=parent
  raw['combatPoints']=early_cp
  raw['servicePeriod']={'start':year,'end':2243}
  raw['damageDiagram']['totalBoxes']=late_boxes-2*count
  raw['damageDiagram']['status']='source-vector-transcribed-reviewed'
  raw['specialNotes']=[f'Original Raiders II early configuration {year}–2243: {early_cp} CP; Light Particle Beams replace the numbered Light Pulse Cannons with the printed two-box alternate icon. Other statistics unchanged.']+[n for n in original.get('specialNotes',[]) if not ('early-service' in n or 'historical configuration' in n)]
  if 'limitedDeploymentPercent' in raw:raw['limitedDeploymentFamily']=original.get('limitedDeploymentFamily',parent)
  raw['selectable']=False;raw['automaticCombatReady']=False
  if raw.get('modelUrl'):
   raw['reuseModel']=True;raw.pop('modelDeferred',None)
  else:
   for k in ('modelUrl','modelFormat','mapToken','reuseModel'):raw.pop(k,None)
   raw['modelDeferred']=True
  old_static=pathlib.Path(original['scsImage']).name
  old_live=old_static.replace('-v1-schematic.svg','-live.svg')
  new_static=old_static.replace('-v1-schematic.svg','-early-v1-schematic.svg')
  new_live=old_live.replace('-live.svg','-early-live.svg')
  raw['scsImage']='/images/'+new_static
  d=out/f'{i:02d}-{raw["id"]}';d.mkdir()
  write(d/'ship.json',raw);(d/'source.pdf').write_bytes(source)
  for src,dst in ((old_static,new_static),(old_live,new_live)):
   base=(root/'public/images'/src).read_text()
   assert ET.fromstring(base).get('viewBox')=='0 0 612 792'
   assert base.count('</svg>')==1
   rendered=base.replace('</svg>',overlay+'</svg>')
   assert len([e for e in ET.fromstring(rendered).iter() if e.get('data-historical-damage-box')])==count*2
   (d/dst).write_text(rendered)
  write(d/'source-review.json',{'sourceSha256':sha(source),'sourceReview':f"Original Raiders II Version 1: 2E/RP2 p.1 reopened and rendered. Printed note specifies {year}–2243, {early_cp} CP and Light Particle Beams in place of Light Pulse Cannons. Original inset has a 15.75 x 33 point vector icon and two 6.75-point vertically aligned boxes; exactly {count} numbered later pulse mounts replaced, keeping printed mount centres, armour, orientation, arcs and hit-chart roll ranges. Source weapon card: 1d10+4 standard damage, -2/hex, +3/+3/+3 fire control, -2 interception, one shot per turn. Original source hash checked, later mount tracks verified against source drawing coordinates. Hull total {late_boxes} minus {count*2} equals {late_boxes-2*count}; nonweapon systems, hangars and cargo unchanged. Both source-derived SVGs explicitly mark later card not installed, show new damage boxes and correct points/chart. Parent remains selectable from 2244; early record inherits deployment limits and points. Other rules and artwork unchanged. Early configuration is derived from the printed inset, not an independent original PDF. Browser rendering acceptance and dedicated models remain separate."})
  print(raw['id'],early_cp,raw['damageDiagram']['totalBoxes'],'source-derived historical configuration')
