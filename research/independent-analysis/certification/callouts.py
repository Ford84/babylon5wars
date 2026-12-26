"""Shared and displaced sector symbols. Anchors in points in the translated page frame."""
import re
def apply(i,arcs,points,mounts):
    def mark(keys,x,y):
        p=min(points,key=lambda p:(p[0]-x)**2+(p[1]-y)**2)
        assert abs(p[0]-x)+abs(p[1]-y)<4,(i,x,y,p)
        for k in keys:
            if isinstance(k,int):
                k,=[v for v in mounts if re.search(r'_0*'+str(k)+'$',v)]
            assert k in mounts
            arcs[k]=p
    def pair(a,b,x,y,u,v):mark(a,x,y);mark(b,u,v)
    n=i.split('-')[1];year=i[-4:] if i[-4:].isdigit() else ''
    if n=='nalor' and year:pair([8,9],[10,11],520,713,586,714)
    if n=='falassa':pair([4,5],[6,7],158,383,442,383)
    if n=='ventrus':mark([8,9],319,732)
    if n=='strela' and year:pair([6,7],[8,9],415,713,481,714)
    if n=='navask' and year:pair([7,8],[9,10],527,696,577,696)
    if n=='valtor' and year:pair([12,13,14],[15,16,17],529,672,562,673)
    if n=='centaurum' and 'wcr' in i:pair([15,16,17],[18,19,20],93,450,498,450)
    if n=='talvan' and year:pair([8,9],[10,11],522,719,573,719)
    if n=='optine' and year:pair([12,13,14],[15,16,17],140,696,173,697)
    if n=='falenna' and year:pair([6,7],[8,9],431,701,478,701)
    if n=='aurillia' and year=='2010':pair([8,9],[10,11],507,679,581,679)
    if n=='garut' and year:mark([11],553,716)
    if n=='asturias' and year=='2012':
        pair([6],[7],510,613,579,613)
        pair([8],[9],510,741,579,741)
    if n=='kendari' and 'wcr' in i:
        mark([4,5],546 if year else 320,643 if year else 226)
        if year:pair([6,7],[8,9],522,699,573,699)
    if n=='balciron' and year:mark([8,9],452,674)
    if n=='equata':pair([4,5],[6,7],166,592,422,592)
    if n=='tatros':mark([1,2],311,338)
    if n=='celerian' and year:pair([8,9],[10,11],424,713,490,714)
    if n=='sakar' and year:pair([1,2],[3,4],524,609,573,609)
    if n=='astur' and year:
        pair([6],[7],512,590,579,590)
        pair([8],[9],512,659,579,659)
    if 'shadow-dreadnought' in i:mark(['slicer_2'],356,266)
    if 'blue-dwarf' in i:mark(['fusion_3'],267,222)
