"""Transcriptions of ARMOR REFIT panels. First column is the undated catalogue ID."""
panels = """
sakar 1875,1980 aft_structure34 main23 jump45
centaurum 1966,2005 aft_structure45 outer34 jump56
nalor 1857,1975 retro45 main34
tacit 1820,1990 weapon_123 side23 aft_structure34 main23
ventrus 1966,2007 main34 side45
strela 1970,2003,2008 retro334 main334 reactor556
navask 1966,2002 retro34 main23
valtor 1870,1966 retro34 centre34 outer23
talvan 1860,1990,2006 forward_structure455
optine 1840,1966,2005 retro344 centre344 outer234 jump445
falenna 1857,1975 side34 aft_structure34 outer23
aurillia 1872,1985,2010 retro344 side344 aft_structure334 main334
asturias 1985,2005,2012 aft_structure344 main344
kasta 1973,2007 forward_structure45 centre23
balsavor 1985,2005 retro34 centre34
kendari 1912,1966 retro34 side34 aft_structure34 jump45
balciron 1850,1985,2005 retro334 side344 aft_structure344 centre334 outer233
equata 2003,2008 retro34 reactor56
varilon 1985,2005 retro34 centre34
celerian 1850,1975,2007 forward_structure455 retro334 centre233 outer223 jump445
astur 1860,1985,2005 retro344 side344 aft_structure334 main334
"""
def panel(i,systems):
    values={}
    for line in panels.strip().splitlines():
        name,years,*codes=line.split()
        if not i.startswith('centauri-'+name+'-v'):continue
        dates=years.split(',')
        j=dates.index(i[-4:]) if i[-4:].isdigit() else 0
        for code in codes:
            kind=code[:-len(dates)]
            for s in systems:
                k=s['id'];labels={k}
                if s['kind']=='thruster':
                    if s['section']=='forward':labels.add('retro')
                    elif s['section']=='aft':labels.update(['main','centre' if 'centre' in k else ('inner' if 'inner' in k else 'outer')])
                    elif k in ('port_thrust','starboard_thrust'):labels.add('side')
                if k.startswith('jump'):labels.add('jump')
                if kind in labels:values[k]=['panel'+dates[j],int(code[j-len(dates)])]
    return values

# Numeric badges and collective callouts read separately from the system coordinates.
def details(i,systems,armour,arcs,sectors,text):
    n=i.split('-')[1]
    def setarm(k,value):armour[k]=['detail',value]
    def group(k,val,x,y):
        setarm(k,val)
        pt=min(sectors,key=lambda p:(p[0]-x)**2+(p[1]-y)**2)
        assert abs(pt[0]-x)+abs(pt[1]-y)<22,(i,k,pt)
        arcs[k]=pt
    for s in systems:
        k=s['id']
        if k not in armour:continue
        if n=='lupa' and k=='drive':setarm(k,4)
        if n=="capit" and k=="retro_centre":setarm(k,3)
        if n=="capit" and k=="jump_primary_centre":setarm(k,4)
        if n=="kasta" and k=="hangar_forward":setarm(k,4)
        if n=="tigarin" and k in ("nl_5","nl_6"):setarm(k,3)
        if n=="sharzha" and k in ("pulsar_9","pulsar_10"):setarm(k,3)
        if i.startswith("vorlon-") and k in ("lightning_4","lightning-4") and n in ("light","heavy"):setarm(k,5)
        if "tlacran" in i and k=="cargo_a":armour[k]=["unmarked",None]
        if n=='centaurum' and 'wcr' in i and 'inner' in k:setarm(k,4)
        if n=='dreadnought' and i.startswith('vorlon-') and k.startswith('lightning_'):
            group(k,6,217 if int(k.split('_')[-1])<=4 else 398,351)
        if not k.startswith(('w_','weapon_')):continue
        j=int(k.split('_')[-1])
        if n=='omega':
            first=9 if '-pulse-' in i else 7
            if first<=j<first+12:group(k,2,187 if j<first+6 else 435,376)
        if n=='warlock':
            if 19<=j<=26:group(k,2,185 if j<23 else 435,426)
            if 5<=j<=8:setarm(k,4)
            if 15<=j<=18:setarm(k,3)
        if n in ('hyperion','hecate') and ("ALL P-BEAMS" in text or "ALL CENTER SPBs" in text) and armour[k][1] is None:
            pt=[p for p in sectors if p[3]==360]
            if len(pt)==1:arcs[k]=pt[0];setarm(k,2)
        if n=='dagkur':group(k,4,314,359)
        if n=='dagkar':group(k,4,310 if j<=6 else 196 if j<=9 else 450,336 if j<=6 else 360)
        if n=='centaurum' and 'wcr' in i:
            if j in (9,10):setarm(k,3)
            if i.endswith('2005') and j in (1,2,3,4,5,6,9,10):setarm(k,4)
            if 15<=j<=20:setarm(k,3)
        if n in ('valtor','optine') and 'wcr' in i and 10<=j<=17:setarm(k,3)
        if n=='tacit' and i.endswith('1990') and 2<=j<=7:setarm(k,2)
        if n=='strela' and i.endswith(('2003','2008')) and 4<=j<=9:setarm(k,2)
        if n=='strela' and i.endswith('2008') and j in (1,2):setarm(k,4)
        if n=='ventrus' and i.endswith('2007') and j in (3,4):setarm(k,4)
        if n=='equata' and i.endswith('2008') and j==1:setarm(k,4)
        if n=='astur' and i.endswith(('1985','2005')) and 6<=j<=9:setarm(k,3)
        if n=='astur' and i.endswith('2005') and j in (4,5):setarm(k,3)
        if n=='falenna' and i.endswith('1975') and 6<=j<=9:setarm(k,2)
        if n=='balciron' and i.endswith(('1985','2005')) and j==8:setarm(k,2)
        if n=='kendari' and i.endswith('1966') and 6<=j<=9:setarm(k,2)
        if armour[k][1] is None:
            single={'sagittarius':3,'nova':3,'tethys':2,'dtarn':3,'gtal':4,'tnorr':2,'navask':2,'optine':3,'garut':3,'asturias':3}
            if n in single:setarm(k,single[n])
        if n=='asturias' and i.endswith('2012') and j<=9:setarm(k,3)
        if n=='aurillia' and i.endswith('1985') and j in (8,9):setarm(k,2)
