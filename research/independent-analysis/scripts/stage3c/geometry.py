import os
from pathlib import Path
ROOT=Path(__file__).resolve().parents[4]
W=Path(os.environ['STAGE3_WORK'])
S=Path(os.environ['STAGE3_SOURCES'])
import fitz,json,math,collections,re
from scipy.optimize import linear_sum_assignment
import numpy as np
from pathlib import Path
root=(ROOT/'research/independent-analysis')
read=lambda p:[json.loads(x) for x in open(p)]
rows=read(root/'game-data-corrections/stage3b-adjudicated-correction-register.jsonl')
comp={r['id']:r for r in read(root/'baseline-v1/comparison.jsonl')}
offset={r['id']:r.get('translation') or [0,0] for r in json.load(open(root/'vector-review/summary.json'))}
g={r['id']:r for r in json.load(open(str(W/'geometry.json')))}
def distance(x,y,rect):
 a,b,c,d=rect
 return math.hypot(max(a-x,0,x-c),max(b-y,0,y-d))
def assignment(points,systems,limit):
 if not points:return {}
 D=np.array([[min(distance(p[0],p[1],b) for b in s['boxes']) for p in points] for s in systems])
 ii,jj=linear_sum_assignment(D)
 return {systems[u]['id']:(points[v],round(D[u,v],2)) for u,v in zip(ii,jj) if D[u,v]<=limit}
out=[]
for r in rows:
 if not r['field'].startswith(('arc/','armour/')):continue
 i=r['id'];f=comp[i]['file'];key=r['field'].split('/')[1];rec={'finding':r['finding'],'id':i,'field':r['field'],'source_file':f,'source_reading':r['source_reading']}
 if f.startswith('local:'):
  rec['status']='source_unavailable';out.append(rec);continue
 page=fitz.open(str(S/(f+'.pdf')))[comp[i]['page']-1]
 words=page.get_text('words');nums=[((a+c)/2,(b+d)/2,int(t)) for a,b,c,d,t,*_ in words if t.isdigit() and len(t)<=2]
 dx,dy=offset.get(i,[0,0])
 for block in page.get_text('dict')['blocks']:
  for line in block.get('lines',[]):
   for span in line['spans']:
    t=span['text'].strip()
    if span['font']=='EngraversGothicBT' and re.fullmatch('[P-Y]',t):
     a,b,c,d=span['bbox'];nums.append(((a+c)/2,(b+d)/2,ord(t)-80))
 badges=[];arcs=[]
 for m in page.get_cdrawings():
  a,b,c,d=m['rect'];w=c-a;h=d-b;items=m['items']
  if 9<w<19 and abs(w-h)<.65 and len(items)==4 and all(z[0]=='c' for z in items):
   n=[n for x,y,n in nums if a<x<c and b<y<d]
   if len(n)==1:badges.append(((a+c)/2+dx,(b+d)/2+dy,n[0]))
  fill=m.get('fill')
  if not fill or not .25<fill[0]<.65 or not 6<=max(w,h)<=28:continue
  lines=[z for z in items if z[0]=='l']
  if len(lines)!=2 or not any(z[0]=='c' for z in items):continue
  l1,l2=lines
  junction=[p for p in l1[1:] if any(math.hypot(p[0]-q[0],p[1]-q[1])<.4 for q in l2[1:])]
  if len(junction)!=1:continue
  x,y=junction[0];ends=[p for z in lines for p in z[1:] if math.hypot(x-p[0],y-p[1])>3]
  if len(ends)!=2:continue
  curves=[z for z in items if z[0]=='c']
  def ang(p):return math.degrees(math.atan2(p[0]-x,y-p[1]))%360
  u,v=ang(curves[0][1]),ang(curves[-1][-1])
  curve=curves[len(curves)//2][1:]
  mid=ang((sum(p[0]*k for p,k in zip(curve,[1,3,3,1]))/8,sum(p[1]*k for p,k in zip(curve,[1,3,3,1]))/8))
  if (mid-u)%360>(v-u)%360:u,v=v,u
  arcs.append((x+dx,y+dy,round(u,2),round((v-u)%360,2)))
 sys=g[i]['systems']
 if r['field'].startswith('armour/'):
  mapping=assignment(badges,sys,30);s=next((s for s in sys if s['id']==key),None)
  rec.update(runtime=s,observed=mapping.get(key),status='badge_matched' if key in mapping else 'unmarked_or_unmatched')
 else:
  mapping=assignment(arcs,[s for s in sys if s['id'] in {m['id'] for m in g[i]['mounts']}],85)
  if i=='centauri-kendari-v3-2e-wcr-1966' and key in ['weapon_4','weapon_5']:
   anchor=min(arcs,key=lambda p:math.hypot(p[0]-546,p[1]-643))
   if math.hypot(anchor[0]-546,anchor[1]-643)<4:mapping[key]=(anchor,round(math.hypot(anchor[0]-546,anchor[1]-643),2))
  mount=next((m for m in g[i]['mounts'] if m['id']==key),None)
  rec.update(runtime=mount,observed=mapping.get(key),status='sector_matched' if key in mapping else 'sector_unmatched')
 out.append(rec)
json.dump(out,open(str(W/'geometry_results.json'),'w'),default=float)
for r in out:print(r['finding'],r['field'],r['status'],r.get('observed'),r.get('runtime',{}).get('armour') if r.get('runtime') else None)
