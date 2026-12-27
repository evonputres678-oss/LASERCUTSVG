"""Built app first-load and offline-screen checks in real Chromium.
Build candidate with sh build.sh; supply a separately built baseline to compare.
CHROMIUM_PATH=/tmp/chromium python test/production-startup-browser.py --baseline /path/to/old/dist
No remote services, physical machine or site deployment.
"""
import argparse
import gzip
import json
import mimetypes
import os
import statistics
import re
import threading
import time
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser()
parser.add_argument('--dist',type=Path,default=Path(__file__).resolve().parent.parent/'dist')
parser.add_argument('--baseline',type=Path,help='built original (before patch)')
parser.add_argument('--runs',type=int,default=3)
args=parser.parse_args()
assert args.runs>=1

def host(root):
    root=root.resolve()
    assert (root/'app.js').is_file(),f'Build missing: {root}'
    @lru_cache(maxsize=512)
    def load(path):
        data=path.read_bytes()
        mime=mimetypes.guess_type(path)[0] or 'application/octet-stream'
        compressed=gzip.compress(data,compresslevel=6) if mime.startswith('text/') or path.suffix in {'.js','.mjs','.json','.svg','.webmanifest'} else None
        return mime,data,compressed
    class Handler(BaseHTTPRequestHandler):
        protocol_version='HTTP/1.1'
        def log_message(self,*_):pass
        def do_GET(self):
            req=urlsplit(self.path).path
            if req=='/app.js' and self.headers.get('X-Test-Delay-App')=='1':
                time.sleep(3)
            headers={}
            if req=='/test-fixture.html':
                mime,data='text/html',b'<!doctype html><title>Cache ownership test</title>'; compressed=None
            elif req=='/api/health':
                mime,data='application/json',b'{"ok":true,"ai":false}'; compressed=None
            else:
                path=(root/(req.lstrip('/') or 'index.html')).resolve()
                if not path.is_relative_to(root) or not path.is_file():
                    self.send_error(404);return
                mime,data,compressed=load(path)
                if req in {'/','/index.html'}:
                    data=data.replace(b'__LASERCUTSVG_ORIGIN__',f'http://127.0.0.1:{self.server.server_port}'.encode())
                    compressed=gzip.compress(data,compresslevel=6)
            if compressed and 'gzip' in self.headers.get('Accept-Encoding',''):
                data=compressed;headers['Content-Encoding']='gzip'
            try:
                self.send_response(200);self.send_header('Content-Type',mime);self.send_header('Content-Length',str(len(data)))
                for k,v in headers.items():self.send_header(k,v)
                self.end_headers();self.wfile.write(data)
            except (BrokenPipeError,ConnectionResetError):pass
    class QuietServer(ThreadingHTTPServer):
        def handle_error(self,request,address):
            # Chrome cancels image connections when a context closes.
            import sys
            if not isinstance(sys.exc_info()[1], (BrokenPipeError,ConnectionResetError)):
                super().handle_error(request,address)
    server=QuietServer(('127.0.0.1',0),Handler)
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    return server,f'http://127.0.0.1:{server.server_port}'

def load_once(browser,origin):
    # Three independent cold loads in a mobile-sized context, with equivalent
    # simulated connection and CPU conditions for each variant.
    context=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block')
    page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    cdp=context.new_cdp_session(page)
    cdp.send('Network.enable')
    cdp.send('Network.setCacheDisabled',{'cacheDisabled':True})
    cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':150,'downloadThroughput':200000,'uploadThroughput':90000,'connectionType':'cellular3g'})
    cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
    page.add_init_script("""new MutationObserver(()=>{
      if(!window.galleryReadyAt && document.querySelector('#shQ') && document.querySelector('#showcase .shcard img'))
        window.galleryReadyAt=performance.now();
      if(!window.dashboardReadyAt && document.documentElement?.dataset.dashboardMode)
        window.dashboardReadyAt=performance.now();
    }).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-dashboard-mode']});""")
    page.goto(origin+'/',wait_until='domcontentloaded',timeout=60000)
    page.wait_for_function('window.galleryReadyAt>0',timeout=60000)
    page.wait_for_selector('#showcase .shcard img',timeout=60000)
    data=page.evaluate(r"""()=>{
      const resources=performance.getEntriesByType('resource');
      const main=resources.find(r=>r.name.endsWith('/app.js'));
      const shared=resources.filter(r=>/\/chunk-[^/]+\.js$/.test(r.name));
      const lazyZip=resources.filter(r=>/\/project-bundle-[^/]+\.js$/.test(r.name));
      const lazyImporter=resources.filter(r=>/\/importers-[^/]+\.js$/.test(r.name));
      const preloads=[...document.querySelectorAll('link[rel=modulepreload]')].map(x=>x.getAttribute('href'));
      return {gallery_ms:Math.round(window.galleryReadyAt),dashboard_ms:Math.round(window.dashboardReadyAt), fcp_ms:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime||0),
        app_start_ms:Math.round(main.startTime),app_response_end_ms:Math.round(main.responseEnd),
        chunk_start_ms:Math.round(Math.min(...shared.map(r=>r.startTime))),chunk_count:shared.length,
        scripts_encoded_bytes:resources.filter(r=>r.name.endsWith('.js')).reduce((sum,r)=>sum+r.encodedBodySize,0),
        dynamic_zip_requested:lazyZip.length,dynamic_importer_requested:lazyImporter.length,preloads,width:document.documentElement.scrollWidth};
    }""")
    assert data['width']==390 and not errors, (data,errors)
    assert data['chunk_count']>0 and not data['dynamic_zip_requested'] and not data['dynamic_importer_requested']
    context.close();return data

def dashboard_early(browser,origin):
    ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block',extra_http_headers={'X-Test-Delay-App':'1'})
    p=ctx.new_page(); p.add_init_script("localStorage.setItem('laser-dashboard-mode','workshop')")
    # Hold only the large entry request in the local test server, simulating
    # a slow connection. The dashboard must restore the saved layout and
    # accept taps before the search and drawing engine have loaded.
    p.goto(origin+'/',wait_until='commit')
    p.wait_for_function("document.documentElement.dataset.dashboardMode==='workshop'",timeout=10000)
    assert p.locator('#shQ').count()==0,'dashboard should initialize before engine'
    p.locator('[data-dashboard-mode=gallery]').tap()
    assert p.evaluate("document.documentElement.dataset.dashboardMode==='gallery'")
    p.wait_for_selector('#showcase .shcard img',timeout=30000)
    assert p.evaluate("document.documentElement.dataset.dashboardMode==='gallery'"),'engine startup undid mode'
    ctx.close();return {'saved_mode_restored_early':True,'touch_switch_survived_engine_startup':True}

def importer_once(browser,origin):
    # Local synthetic closed rectangle, no external drawings or network service.
    dxf='\n'.join(['0','SECTION','2','ENTITIES','0','LWPOLYLINE','90','4','70','1',
                   '10','0','20','0','10','40','20','0','10','40','20','30','10','0','20','30',
                   '0','ENDSEC','0','EOF',''])
    ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
    p=ctx.new_page(); errors=[]; p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(origin+'/',wait_until='domcontentloaded')
    p.wait_for_selector('#showcase .shcard img',timeout=30000)
    p.locator('[data-src=image]').click()
    assert not p.evaluate("performance.getEntriesByType('resource').some(r=>/importers-[^/]+[.]js$/.test(r.name))")
    with p.expect_response(lambda res: re.search(r'/importers-[^/]+[.]js$',res.url) is not None,timeout=30000) as lazy:
        p.locator('#file').set_input_files({'name':'rectangle.dxf','mimeType':'application/dxf','buffer':dxf.encode()})
    assert lazy.value.ok
    p.wait_for_function("document.querySelector('#dropText').textContent==='rectangle.svg' && !document.querySelector('#thumb').hidden")
    p.wait_for_function("!document.querySelector('#download').disabled && document.querySelector('#preview > svg')",timeout=60000)
    assert not errors,errors
    ctx.close()
    return {'requested_on_demand':True,'converted_preview':True}

def offline_once(browser,origin,expect):
    ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1)
    p=ctx.new_page();p.goto(origin+'/test-fixture.html')
    p.evaluate("""async()=>{
      const c=await caches.open('unrelated-app-cache');await c.put('/other-data',new Response('keep'));
      await caches.open('laser-offline-v1');
    }""")
    p.goto(origin+'/',wait_until='load',timeout=60000)
    p.wait_for_function('navigator.serviceWorker.controller!==null',timeout=20000)
    p.wait_for_function("document.querySelector('#shQ')")
    keys=p.evaluate('caches.keys()')
    preserved=p.evaluate("""async()=>{const c=await caches.match('/other-data');return c?await c.text()=== 'keep':false;}""")
    ctx.set_offline(True)
    p.reload(wait_until='load',timeout=30000)
    assert p.locator('h1').inner_text()=='No internet'
    # If the network is unavailable, the fallback should display its small icon.
    p.wait_for_timeout(300)
    icon=p.locator('main img').evaluate('img=>img.complete&&img.naturalWidth>0')
    ctx.set_offline(False);p.reload(wait_until='domcontentloaded',timeout=60000)
    p.wait_for_selector('#showcase .shcard img',timeout=60000)
    result={'unrelated_cache_preserved':preserved,'owned_old_cache_removed':'laser-offline-v1' not in keys,'offline_icon_loaded':icon,'online_recovery':True,'cache_names':keys}
    if expect:
        assert preserved and result['owned_old_cache_removed'] and icon,result
    ctx.close();return result

servers=[]
try:
    candidate=host(args.dist);servers.append(candidate[0])
    baseline=host(args.baseline) if args.baseline else None
    if baseline:servers.append(baseline[0])
    with sync_playwright() as p:
        launch={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage']}
        if os.environ.get('CHROMIUM_PATH'):launch['executable_path']=os.environ['CHROMIUM_PATH']
        browser=p.chromium.launch(**launch)
        results={'baseline':[],'candidate':[]}
        for i in range(args.runs):
            sequence=[('candidate',candidate)]
            if baseline:sequence.append(('baseline',baseline))
            if i%2==0:sequence.reverse()
            for label,server in sequence:
                detail=load_once(browser,server[1]);results[label].append(detail)
                if label=='candidate':
                    assert detail['preloads'] and all(re.fullmatch(r'chunk-[A-Z0-9]+[.]js',x) for x in detail['preloads']),detail
                print(json.dumps({'run':i+1,'variant':label,**detail}),flush=True)
        results['dashboard_early']=dashboard_early(browser,candidate[1])
        results['lazy_import_candidate']=importer_once(browser,candidate[1])
        results['offline_candidate']=offline_once(browser,candidate[1],True)
        if baseline:results['offline_baseline']=offline_once(browser,baseline[1],False)
        for label in ['baseline','candidate']:
            if results[label]:
                results[label+'_median']={k:statistics.median(r[k] for r in results[label]) for k in ['gallery_ms','dashboard_ms','fcp_ms','app_start_ms','chunk_start_ms','scripts_encoded_bytes']}
        print(json.dumps(results,indent=2),flush=True)
        browser.close()
finally:
    for server in servers:server.shutdown();server.server_close()
