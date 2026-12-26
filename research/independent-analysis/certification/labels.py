import re
def normal(s):
    s=s.lower().replace('_',' ').replace('port/stb','side').replace('c & c','command')
    for a,b in [('hvy','heavy'),('lt','light'),('med','medium'),('std','standard'),('struct','structure'),('ep','electro pulse')]:
        s=re.sub(r'\b'+a+r'\b',b,s)
    return re.sub('[^a-z0-9]','',s)
def target(s,k,section):
    a=normal(s);b=normal(k)
    if a==b:return True
    if a=='structure' and b in (normal(section)+'structure','sidestructure','primarystructure'):return True
    if a=='sidestructure' and b in ('portstructure','starboardstructure'):return True
    return (a,b) in [('primaryhit','primary'),('jumpengine','jumpdrive'),('tractorbeam','tractor'),('forwardweapon1','forwardweapon')]

def equivalent(s,k,section):
    if target(s,k,section):return True
    a=normal(s);b=normal(k)
    if a==normal(section)+b and b in ['structure','hangar','reactor','sensors']:return True
    if a=='sidehangar' and section in ['port','starboard','side'] and b=='hangar':return True
    return b==dict(jumpdrive='jumpengine',cinc='command',cc='command',sensor='sensors',
        rollagain='shadowreroll',imprneutronlaser='improvedneutronlaser',slicerbeam='slicer',
        lightslicerbeam='lightslicer',vortexdisruptor='vortex',photontorpedo='photon',
        sentinelpointdefense='sentinelpointdefence',heavyinterceptorbtty='heavyinterceptorbattery',
        heavylaser='heavylasercannon',mediumlaser='mediumlasercannon',lightlaser='lightlasercannon',
        mediumplasma='mediumplasmacannon',sidethruster='sidethrust',hanger='hangar',
        weapon2and3='weapon23').get(a)
