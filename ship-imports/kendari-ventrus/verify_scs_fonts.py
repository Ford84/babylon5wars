#!/usr/bin/env python3
"""Render actual game font-face rules and exact SCS SVGs in Chromium.
Requires playwright, Pillow, lxml. No application login or production access.
"""
import argparse, functools, http.server, json, re, shutil, threading, urllib.parse
from pathlib import Path
from lxml import etree as E
from playwright.sync_api import sync_playwright
from PIL import Image
from io import BytesIO
NS='{http://www.w3.org/2000/svg}'
ALLOWED=set('svg g path text tspan image defs use clipPath rect line polygon polyline circle ellipse'.split())
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--bundle',type=Path,required=True);ap.add_argument('--repo',type=Path,required=True);a=ap.parse_args();base=a.bundle.resolve();repo=a.repo.resolve();fonts=repo/'public/fonts';css='\n'.join(re.findall(r'@font-face\s*\{[^}]+\}',(repo/'src/style.css').read_text()))
 class Handler(http.server.SimpleHTTPRequestHandler):
  def translate_path(self,path):
   name=urllib.parse.unquote(urllib.parse.urlsplit(path).path)
   if name.startswith('/fonts/'):return str(fonts/Path(name).name)
   return str(base/'public/images'/Path(name).name)
  def log_message(self,*args):pass
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}'
 tracks=json.loads((base/'damage-tracks.json').read_text());aud=[];preview=base/'previews';preview.mkdir(exist_ok=True)
 try:
  with sync_playwright() as p:
   executable=shutil.which('chromium') or shutil.which('google-chrome');kwargs={'headless':True,'args':['--no-sandbox']};
   if executable:kwargs['executable_path']=executable
   browser=p.chromium.launch(**kwargs);page=browser.new_page(viewport={'width':1224,'height':1584},device_scale_factor=1)
   page.goto(url+'/');session=page.context.new_cdp_session(page);session.send('DOM.enable');session.send('CSS.enable')
   for slug,ts in tracks.items():
    for kind,name in [('live',slug+'-live.svg'),('static',slug+f'-v{3 if slug.startswith("kendari") else 1}-schematic.svg')]:
     xml=(base/'public/images'/name).read_text();r=E.fromstring(xml.encode());assert r.get('viewBox')=='0 0 612 792';text=list(r.iter(NS+'text'));families={t.get('font-family'):t.get('font-weight') for t in text}
     if kind=='live':
      assert text and all(',' not in f for f in families)
      for n in r.iter():
       assert E.QName(n).localname in ALLOWED,n.tag
       for k,v in n.attrib.items():
        k=E.QName(k).localname;assert not k.lower().startswith('on') and k!='style'
        if k=='href':assert re.fullmatch(r'#[\w.\-]+|data:image/(png|jpeg);base64,[A-Za-z0-9+/=\s]+',v),v[:100]
        if re.search(r'url\s*\(',v,re.I):assert re.fullmatch(r'url\(#[\w.\-]+\)',v),v
     else:assert not text and r.get('data-artwork')=='exact-project-font-outlines'
     page.set_content(f'<html><head><style>{css}</style></head><body style="margin:0;background:white"><svg id="sheet" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1224" height="1584" viewBox="0 0 612 792"></svg></body></html>')
     loaded=page.evaluate('''async ({xml,families})=>{const d=new DOMParser().parseFromString(xml,'image/svg+xml');if(d.querySelector('parsererror'))throw Error('SVG parse');const fonts={};for(const [f,w] of Object.entries(families)){const fs=await document.fonts.load(`${w} 12px "${f}"`);if(!fs.length||fs.some(x=>x.status!=='loaded'))throw Error('Exact font did not load: '+f);fonts[f]=fs.map(x=>({family:x.family,status:x.status,weight:x.weight}));}document.querySelector('#sheet').innerHTML=d.documentElement.innerHTML;await document.fonts.ready;return fonts;}''',{'xml':xml,'families':families})
     # Verify actual custom face usage, not just CSS font-family declarations.
     actual={}
     for f,w in families.items():
      page.evaluate('''({f,w})=>{let p=document.querySelector('#font-probe');if(!p){p=document.createElement('span');p.id='font-probe';p.style.position='absolute';p.style.top='0';p.style.left='0';document.body.append(p);}p.style.fontFamily='"'+f+'"';p.style.fontWeight=w;p.textContent='ABC 123';p.getBoundingClientRect();}''',{'f':f,'w':w})
      page.evaluate('''async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));document.querySelector('#font-probe').getBoundingClientRect();}''')
      d=session.send('DOM.getDocument');node=session.send('DOM.querySelector',{'nodeId':d['root']['nodeId'],'selector':'#font-probe'});faces=session.send('CSS.getPlatformFontsForNode',{'nodeId':node['nodeId']})['fonts'];assert faces and all(x['isCustomFont'] for x in faces),(f,faces);actual[f]=faces
     page.evaluate("document.querySelector('#font-probe')?.remove()")
     png=page.screenshot();(preview/f'{slug}-{kind}.png').write_bytes(png);im=Image.open(BytesIO(png)).convert('RGB');bad=[];white=0
     for id,t in ts.items():
      for box in t['damageBoxes']:
       x,y,X,Y=box['rect'];pixel=im.getpixel((int(x+X),int(y+Y)));white+=min(pixel)>215
       if min(pixel)<=215:bad.append((id,box['id'],pixel))
     assert not bad,(slug,kind,bad[:8]);aud.append({'ship':slug,'artwork':kind,'allCentresAligned':True,'visibleWhiteDamageSquareCentres':white,'svgWhitelistPassed':kind=='live','loadedFonts':loaded,'actualCustomFonts':actual})
   browser.close()
 finally:server.shutdown();server.server_close()
 (base/'browser-audit.json').write_text(json.dumps(aud,indent=2)+'\n');print('Verified',len(aud),'renders;',sum(x['visibleWhiteDamageSquareCentres'] for x in aud),'white damage-square centre checks; exact custom font faces used.')
if __name__=='__main__':main()
