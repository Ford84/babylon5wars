#!/usr/bin/env python3
"""Replace substituted PDF renderer glyphs with the project's original SCS fonts.

The existing source vector geometry, image, glyph positions, colouring and damage
path IDs are retained. Only text-outline definitions and Badloc horizontal glyph
metrics are changed. No installed system fallback fonts are used.
"""
from pathlib import Path
import re, html, hashlib
import xml.etree.ElementTree as ET
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from statistics import median
ROOT=Path(__file__).resolve().parents[1]
FONT_DIR=ROOT/'public/fonts'
FONTS={1:('City Medium','city-medium.ttf'),2:('Engravers Gothic BT','EngraversGothic BT Regular.ttf'),3:('Badloc ICG','Badloc ICG.ttf'),4:('Omni Black','OmniBlackRegular.ttf'),5:('OCR-A BT','OCR-a___.ttf')}
SVG=ROOT/'public/images/secundus-v2-schematic.svg'
MARKER='SCS fonts: City Medium, Engravers Gothic BT, Badloc ICG, Omni Black, OCR-A BT; font-aware outlines'
NS={'s':'http://www.w3.org/2000/svg'}
HREF='{http://www.w3.org/1999/xlink}href'
def read_matrix(value):
    assert value.startswith('matrix(') and value.endswith(')'),value
    nums=[float(x) for x in re.split(r'[,\s]+',value[7:-1].strip())]
    assert len(nums)==6, value
    return nums
def fmt(x): return f'{x:.12g}'
def main():
    source=SVG.read_text(encoding='utf-8')
    if MARKER in source:
        print('Secundus font outlines already corrected');return
    root=ET.fromstring(source)
    uses=root.findall('.//s:use',NS)
    outlines={}
    font_data={}
    for num,(name,filename) in FONTS.items():
        font=TTFont(FONT_DIR/filename)
        font_data[num]=(font,font.getGlyphSet(),font.getBestCmap(),font['head'].unitsPerEm)
        print(f'{name}: {filename}, {font_data[num][3]} units/em')
    glyphs={}
    for u in uses:
        gid=u.get(HREF,'').lstrip('#')
        m=re.fullmatch(r'font_(\d+)_(\d+)',gid)
        if not m: continue
        num=int(m.group(1))
        c=u.get('data-text')
        assert c is not None and len(c)==1,(gid,c)
        assert gid not in glyphs or glyphs[gid]==(num,c),(gid,c,glyphs.get(gid))
        glyphs[gid]=(num,c)
    assert len(glyphs)==145,len(glyphs)
    advances={}
    for gid,(num,c) in glyphs.items():
        font,gs,cmap,upem=font_data[num]
        if c in (' ','\ufffd','\t'):
            d='';advance=font['hmtx'].metrics[cmap[32]][0]
        else:
            gname=cmap.get(ord(c))
            assert gname is not None,(FONTS[num][0],repr(c))
            pen=SVGPathPen(gs)
            gs[gname].draw(pen)
            d=pen.getCommands()
            assert d,(FONTS[num][0],repr(c))
            advance=font['hmtx'].metrics[gname][0]
        outlines[gid]=(d,upem)
        advances[gid]=advance/upem
    # Keep the original glyph IDs and transforms used by the source SVG.
    # Badloc in the source PDF is a narrow title treatment; as for the
    # existing Primus, limit each glyph's width to its original advance.
    matches=list(re.finditer(r'<use\b[^>]*\/>',source))
    assert len(matches)==len(uses)==1903,(len(matches),len(uses))
    replacements={}
    title_widths={}
    for i,u in enumerate(uses):
        gid=u.get(HREF,'').lstrip('#')
        if glyphs.get(gid,(None,None))[0]!=3: continue
        mat=read_matrix(u.get('transform'))
        assert mat[1]==mat[2]==0 and mat[0]>0 and mat[3]<0,mat
        if i+1<len(uses):
            nxt=uses[i+1];nextgid=nxt.get(HREF,'').lstrip('#')
            if glyphs.get(nextgid,(None,None))[0]==3:
                nm=read_matrix(nxt.get('transform'))
                if nm[:4]==mat[:4] and abs(nm[5]-mat[5])<.0001 and nm[4]>mat[4]:
                    advance=advances[gid]
                    factor=min(1,(nm[4]-mat[4])/(mat[0]*advance)) if advance else 1
                    assert factor>0, (gid,mat,nm)
                    title_widths.setdefault(gid,[]).append(factor)
                    replacements[i]=factor
    # Terminal letters use the same horizontal treatment as that glyph elsewhere.
    for i,u in enumerate(uses):
        gid=u.get(HREF,'').lstrip('#')
        if glyphs.get(gid,(None,None))[0]==3:
            mat=read_matrix(u.get('transform'))
            mat[0]*=replacements.get(i,median(title_widths.get(gid,[1])))
            val='matrix('+','.join(fmt(x) for x in mat)+')'
            replacements[i]=re.sub(r'transform="[^"]+"','transform="'+val+'"',matches[i].group())
    output=[];last=0
    for i,m in enumerate(matches):
        output.extend([source[last:m.start()],replacements.get(i,m.group())]);last=m.end()
    output.append(source[last:]);result=''.join(output)
    for gid,(d,upem) in outlines.items():
        replacement=f'<path id="{gid}" data-scs-font="{FONTS[glyphs[gid][0]][0]}" transform="scale({fmt(1/upem)})" d="{d}"/>'
        result,count=re.subn(r'<path id="'+re.escape(gid)+r'" d="[^"]*"\s*/>',lambda m:replacement,result)
        assert count==1,(gid,count)
    result=result.replace('</desc>', '; '+MARKER+'</desc>',1)
    final=ET.fromstring(result)
    def geometry(tree):
        return [(e.tag,dict(e.attrib),e.text) for e in tree.iter() if e.tag.rsplit('}',1)[-1] in ('path','image') and not e.get('id','').startswith('font_')]
    assert geometry(root)==geometry(final),'Original non-text geometry changed'
    assert len(final.findall('.//s:use',NS))==1903
    boxes=[e for e in final.findall('.//s:path',NS) if re.fullmatch(r'(?:heavy_|twin_|tractor_|forward_|aft_|port_|starboard_|primary_|reactor|command|engine|sensors|hangar|jump_aft_|shuttle_|larisi_)[^:]*:\d+',e.get('id',''))]
    assert len(boxes)==627,len(boxes)
    SVG.write_text(result,encoding='utf-8')
    print(f'Corrected {len(outlines)} original-font glyph definitions and {len(uses)} positioned characters; {len(boxes)} damage paths unchanged.')
    print('SVG SHA256:',hashlib.sha256(result.encode()).hexdigest())
if __name__=='__main__': main()
