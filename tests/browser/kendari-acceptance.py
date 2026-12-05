"""Run against Vite dev server. Real React SCS/3D components; no production login or DB."""
import json, shutil, pathlib, math
from playwright.sync_api import sync_playwright
from urllib.parse import urlencode
ids=['centauri-kendari-v3-2e-wcr','centauri-kendari-v3-2e-wcr-1966','centauri-ventrus-v1-2e-v6','centauri-ventrus-v1-2e-v6-2007']
out=pathlib.Path('/tmp/kv-gameplay');out.mkdir(exist_ok=True)
reports=[]
with sync_playwright() as p:
    chrome=shutil.which('chromium') or shutil.which('google-chrome')
    browser=p.chromium.launch(executable_path=chrome or None,headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage','--disable-gpu-sandbox'])
    page=browser.new_page(viewport={'width':1500,'height':1100})
    errors=[];page.on('pageerror',lambda e:(errors.append(str(e)),print('PAGE ERROR:',str(e),flush=True)))
    for id in ids:
        def go(mode):
            page.goto('http://127.0.0.1:5173/tests/browser/kendari-acceptance.html?'+urlencode(dict(id=id,mode=mode)),wait_until='networkidle')
        print('Testing',id,flush=True)
        go('scs')
        page.locator('svg.live-scs-page .scs-font-artwork text').first.wait_for(state='attached',timeout=15000)
        page.locator('svg.live-scs-page').wait_for(state='visible',timeout=15000)
        assert page.locator('svg.live-scs-page .scs-font-artwork > use').count()>0,id
        assert page.locator('svg.live-scs-page path[stroke="#ab0724"]').count()==2,id
        page.screenshot(path=str(out/(id+'-scs.png')))
        print('SCS loaded',id,flush=True)
        go('preview')
        print('WebGL2:',page.evaluate("!!document.createElement('canvas').getContext('webgl2')"),flush=True)
        print('GLB response:',page.evaluate("""async()=>{const r=await fetch('/models/ships/centauri-kendari-ventrus.glb.gz');return {status:r.status,encoding:r.headers.get('content-encoding'),first:Array.from(new Uint8Array(await r.arrayBuffer()).slice(0,4))}}"""),flush=True)
        if id==ids[0]:
            decoded=page.evaluate("""async()=>{const {decodeCompressedGlb}=await import('/src/model-loaders.js');const r=await fetch('/models/ships/centauri-kendari-ventrus.glb.gz');const bytes=await r.arrayBuffer();const raw=await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();const a=await decodeCompressedGlb(new Response(raw));const b=await decodeCompressedGlb(new Response(bytes,{headers:{'Content-Encoding':'gzip'}}));return {a:a.byteLength,b:b.byteLength,expected:bytes.byteLength}}""")
            assert decoded['a']==decoded['b']==decoded['expected'],decoded
        model=page.evaluate('window.modelAudit()')
        print('GLB parsed',model,flush=True)
        page.get_by_role('button',name='Preview ',exact=False).click()
        page.locator('.model-viewer-status').wait_for(timeout=10000)
        page.wait_for_function("document.querySelector('.model-viewer-status')?.textContent && !document.querySelector('.model-viewer-status').textContent.startsWith('Loading model')",timeout=15000)
        status=page.locator('.model-viewer-status').inner_text()
        print('Preview status:',status,flush=True)
        assert 'drag to rotate' in status,status
        assert page.locator('.model-showcase-canvas canvas').count()==1
        assert model['meshes']>0 and model['materials']>=5 and all(math.isfinite(x) and x>0 for x in model['size']),model
        assert abs(model['scaled']-18)<1e-6 and model['previewSize']==28 and all(abs(y)<1e-9 for y in model['yaws']),model
        page.locator('.model-showcase-canvas').screenshot(path=str(out/(id+'-model.png')))
        print('Preview loaded',id,model,flush=True)
        go('map')
        page.get_by_text('Ship Models Loaded',exact=True).wait_for(timeout=45000)
        assert page.locator('.map3d-viewport canvas').count()==1
        page.locator('.map3d-viewport').screenshot(path=str(out/(id+'-map.png')))
        print('Tactical map loaded',id,flush=True)
        reports.append(dict(id=id,inlineScs=True,damageCrosses=2,model=model,mapLoaded=True))
    assert not errors,errors
    browser.close()
(out/'browser-report.json').write_text(json.dumps(reports,indent=2))
print(json.dumps(reports,indent=2))
