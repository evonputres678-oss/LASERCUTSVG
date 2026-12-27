"""Actual Chromium download + independent PDF parser of production layout.
Run: sh build.sh; CHROMIUM_PATH=/tmp/chromium python test/vector-pdf-browser.py
Requires Python Playwright, Pillow and PyMuPDF, only synthetic/local fixtures.
"""
import io
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
import zipfile
import xml.etree.ElementTree as ET

import fitz
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent.parent / 'dist'
assert (root / 'app.js').is_file(), 'build first'
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs): super().__init__(*args,directory=str(root),**kwargs)
    def log_message(self,*args): pass
    def do_GET(self):
        if self.path.startswith('/api/health'):
            self.send_response(200);self.send_header('Content-Type','application/json');self.end_headers();self.wfile.write(b'{"ok":true,"ai":false}');return
        super().do_GET()

server = ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}/'
def ready(page):
    js="!document.querySelector('#download').disabled && document.querySelector('#preview > svg') && document.querySelector('#preview').getAttribute('aria-busy')==='false'"
    page.wait_for_function(js,timeout=60000)
    page.wait_for_timeout(1400)
    page.wait_for_function(js,timeout=60000)

def getfile(page,selector,directory,ext):
    with page.expect_download(timeout=30000) as event: page.locator(selector).click()
    d=event.value
    assert d.suggested_filename.endswith(ext), d.suggested_filename
    result=Path(directory)/d.suggested_filename
    d.save_as(str(result))
    return result

def size_svg(data):
    el=ET.fromstring(data)
    return tuple(float(el.attrib[k].removesuffix('mm')) for k in ('width','height'))

def validate_pdf(path,expected):
    with fitz.open(path) as pdf:
        assert len(pdf)==len(expected),(len(pdf),len(expected))
        for page,(w,h) in zip(pdf,expected):
            assert abs(page.rect.width*25.4/72-w)<.005
            assert abs(page.rect.height*25.4/72-h)<.005
            paths=page.get_drawings()
            assert paths and any(p.get('color')==(1.,0.,0.) for p in paths)
            assert not page.get_images()
        return len(pdf)

try:
    with TemporaryDirectory() as tmp, sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox'])
        page=b.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
        errors=[]; outside=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        def route(r):
            if r.request.url.startswith(origin) or r.request.url.startswith(('data:','blob:')):
                r.continue_()
            else:
                outside.append(r.request.url);r.abort()
        page.route('**/*',route)
        page.goto(origin,wait_until='domcontentloaded')
        page.wait_for_selector('.shcard')
        page.locator('#shQ').fill('Three-tier handmade stationery market display')
        page.locator('#shQ').press('Enter')
        page.locator('.shopen[data-scid="wg5-cards"]').click()
        ready(page)
        assert page.locator('#project').input_value()=='workshop'
        assert page.locator('#wkKind').input_value()=='tierdisplay'
        bundle=getfile(page,'#downloadBundle',tmp,'.zip')
        with zipfile.ZipFile(bundle) as z:
            expected=[size_svg(z.read(n)) for n in z.namelist() if n.endswith('.svg')]
        assert len(expected)>1,expected
        page.locator('#moreDl summary').click()
        all_pdf=getfile(page,'#savePdfAll',tmp,'.pdf')
        assert validate_pdf(all_pdf,expected)==len(expected)
        page.locator('#sheetSeg button[data-i="1"]').click()
        single=getfile(page,'#savePdf',tmp,'.pdf') if page.locator('#savePdf').is_visible() else None
        if single is None:
            page.locator('#moreDl summary').click()
            single=getfile(page,'#savePdf',tmp,'.pdf')
        assert validate_pdf(single,[expected[1]])==1
        print('PASS actual multi-sheet and selected sheet PDF, SVG dimension agreement',expected,flush=True)

        # Narrow layout and localized menu remain accessible and bounded.
        page.set_viewport_size({'width':320,'height':844})
        page.locator('.langsw [data-lang=ar]').click()
        page.wait_for_function("document.documentElement.dir==='rtl'")
        page.wait_for_function("document.querySelector('#savePdf').textContent.includes('مخطط')")
        assert page.evaluate('document.documentElement.scrollWidth')<=320
        # A genuine raster Photo engrave still exports its SVG, but not a
        # misleading PDF containing only the border.
        page.locator('[data-src=image]').click()
        img=Image.new('RGB',(128,96),'white');ImageDraw.Draw(img).ellipse((15,10,115,90),fill='black')
        buf=io.BytesIO();img.save(buf,'PNG')
        page.locator('#file').set_input_files({'name':'fixture.png','mimeType':'image/png','buffer':buf.getvalue()})
        page.wait_for_function("document.querySelector('#dropText').textContent.includes('fixture.png')")
        page.locator('[data-mode=photo]').click()
        ready(page)
        assert page.locator('#savePdf').is_disabled()
        assert page.locator('#savePdfAll').is_hidden() or page.locator('#savePdfAll').is_disabled()
        assert not page.locator('#download').is_disabled()
        assert not errors, errors
        assert not outside, outside
        print('PASS 320px Arabic, native photo exclusion, original SVG available, no page errors or external requests',flush=True)
        b.close()
finally:
    server.shutdown(); server.server_close()
