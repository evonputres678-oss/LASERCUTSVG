"""Optional native Chromium file-input and decoder regression on the built app.

Run: sh build.sh
     CHROMIUM_PATH=/path/to/chromium python test/native-import-browser.py
Requires Python Playwright and Pillow (not app dependencies). All files are
small synthetic fixtures, served or uploaded locally. No laser is connected.
"""
import argparse
import base64
import io
import json
import os
import threading
import xml.etree.ElementTree as ET
import zlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--repo', type=Path, default=Path(__file__).resolve().parent.parent)
args = parser.parse_args()
root = args.repo.resolve() / 'dist'
if not (root / 'app.js').is_file():
    raise SystemExit('Build first: sh build.sh')


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(root), **kw)

    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.path.split('?')[0] == '/api/health':
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(b'{"ok":true,"ai":false,"google":null}')
            return
        super().do_GET()


server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
origin = f'http://127.0.0.1:{server.server_port}'
ns = '{http://www.w3.org/2000/svg}'


def raster(fmt):
    im = Image.new('RGB', (240, 160), 'white')
    d = ImageDraw.Draw(im)
    d.rectangle((22, 20, 100, 130), fill='black')
    d.ellipse((121, 20, 218, 130), fill='black')
    d.ellipse((142, 42, 197, 108), fill='white')
    out = io.BytesIO()
    options = {'quality': 95} if fmt == 'JPEG' else {'lossless': True} if fmt == 'WEBP' else {}
    im.save(out, format=fmt, **options)
    return out.getvalue()


def payload(name, mime, data):
    return {'name': name, 'mimeType': mime, 'buffer': data if isinstance(data, bytes) else data.encode()}


def vector_pdf(content=None, filters=b'/FlateDecode'):
    """Standards-shaped PDF with catalog, page tree, compressed stream and xref."""
    if content is None:
        content = zlib.compress(b'20 20 120 80 re S\n35 35 30 30 re S\n')
    objects = [
        b'<< /Type /Catalog /Pages 2 0 R >>',
        b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
        b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 150] /Resources << >> /Contents 4 0 R >>',
        b'<< /Length ' + str(len(content)).encode() + b' /Filter ' + filters + b' >>\nstream\n' + content + b'\nendstream',
    ]
    pdf = bytearray(b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n')
    offsets = [0]
    for i, obj in enumerate(objects, 1):
        offsets.append(len(pdf))
        pdf.extend(f'{i} 0 obj\n'.encode() + obj + b'\nendobj\n')
    xref = len(pdf)
    pdf.extend(f'xref\n0 {len(offsets)}\n0000000000 65535 f \n'.encode())
    for offset in offsets[1:]:
        pdf.extend(f'{offset:010d} 00000 n \n'.encode())
    pdf.extend(f'trailer\n<< /Root 1 0 R /Size {len(offsets)} >>\nstartxref\n{xref}\n%%EOF\n'.encode())
    return bytes(pdf)


svg = ('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80">'
       '<rect x="10" y="10" width="35" height="60" fill="#000"/>'
       '<circle cx="83" cy="40" r="30" fill="#000"/>'
       '<circle cx="83" cy="40" r="15" fill="#fff"/></svg>')
dxf = '\r\n'.join(map(str, [
    0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1015', 9, '$INSUNITS', 70, 4, 0, 'ENDSEC',
    0, 'SECTION', 2, 'ENTITIES',
    0, 'LWPOLYLINE', 100, 'AcDbEntity', 8, 'CUT', 100, 'AcDbPolyline', 90, 4, 70, 1,
    10, 0, 20, 0, 10, 40, 20, 0, 10, 40, 20, 30, 10, 0, 20, 30,
    0, 'CIRCLE', 100, 'AcDbEntity', 8, 'CUT', 100, 'AcDbCircle', 10, 20, 20, 15, 40, 6,
    0, 'ENDSEC', 0, 'EOF',
]))
png = raster('PNG')
valid = [
    payload('png-silhouette.png', 'image/png', png),
    payload('jpeg-silhouette.jpg', 'image/jpeg', raster('JPEG')),
    payload('webp-silhouette.webp', 'image/webp', raster('WEBP')),
    payload('svg-shapes.svg', 'image/svg+xml', svg),
    payload('legacy-svg.svg', 'image/svg+xml',
            '<?xml version="1.0"?><!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "https://example.invalid/never.dtd">' + svg),
    payload('embedded-svg.svg', 'image/svg+xml',
            '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160"><image width="240" height="160" href="data:image/png;base64,'
            + base64.b64encode(png).decode() + '"/></svg>'),
    payload('cad-shapes.dxf', 'application/dxf', dxf),
    payload('pdf-shapes.pdf', 'application/pdf', vector_pdf()),
    *[payload(name + '.pdf', 'application/pdf', (root.parent / 'test' / 'samples' / (name + '.pdf')).read_bytes())
      for name in ('reportlab-ascii85-vector', 'reportlab-ascii85-forms')],
]
invalid = [
    (payload('empty.png', 'image/png', b''), 'empty'),
    (payload('broken.jpg', 'image/jpeg', b'not a picture'), 'could not be opened'),
    (payload('bad.svg', 'image/svg+xml',
             '<svg xmlns="http://www.w3.org/2000/svg"><path fill="none" stroke="red" d="M0 0L10 10L5"/></svg>'),
     'invalid or non-finite'),
    (payload('linked.svg', 'image/svg+xml',
             '<svg xmlns="http://www.w3.org/2000/svg"><image href="https://example.invalid/never.png"/></svg>'),
     'outside content'),
    (payload('bad.dxf', 'application/dxf', dxf.replace('40\r\n20\r\n0', 'junk\r\n20\r\n0', 1)),
     'invalid or non-finite'),
    (payload('broken.pdf', 'application/pdf',
             b'%PDF-1.4\n1 0 obj << /Type /Page /Contents 2 0 R >> endobj\n2 0 obj << /Length 100 >> stream\n'),
     'Truncated PDF'),
    (payload('bad-ascii85.pdf', 'application/pdf', vector_pdf(b'!z~>', b'/ASCII85Decode')),
     'Malformed PDF ASCII85'),
    (payload('bad-flate-chain.pdf', 'application/pdf',
             vector_pdf(base64.a85encode(zlib.compress(b'0 0 10 10 re S')[:-1]) + b'~>',
                        b'[/ASCII85Decode /FlateDecode]')), 'Malformed PDF Flate'),
    (payload('oversized-chain.pdf', 'application/pdf',
             vector_pdf(base64.a85encode(zlib.compress(b' ' * (32*1024*1024+1))) + b'~>',
                        b'[/A85 /Fl]')), 'too complex'),
    (payload('big.png', 'image/png', b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR' + (100000).to_bytes(4, 'big') * 2),
     'too large'),
]


def ready(page):
    test = """()=>!document.querySelector('#download').disabled &&
        document.querySelector('#preview > svg') &&
        document.querySelector('#preview').getAttribute('aria-busy')==='false'"""
    page.wait_for_function(test, timeout=60000)
    page.wait_for_timeout(1500)
    page.wait_for_function(test, timeout=60000)


def state(page):
    return page.evaluate("""()=>({
      name:document.querySelector('#dropText').textContent,
      thumb:document.querySelector('#thumb').src,
      natural:[document.querySelector('#thumb').naturalWidth,document.querySelector('#thumb').naturalHeight],
      preview:document.querySelector('#preview').innerHTML,
      disabled:document.querySelector('#download').disabled,
      busy:document.querySelector('#preview').getAttribute('aria-busy'),
      library:JSON.parse(sessionStorage.getItem('laser-svg-maker-svgs')||'[]').length
    })""")


def accepted(page, file, keyboard=False):
    if keyboard:
        # The visible Choose a picture control is accessible by keyboard and
        # opens the actual file chooser. Subsequent cases use native input files.
        page.locator('#copyFile').focus()
        with page.expect_file_chooser() as chooser:
            page.locator('#copyFile').press('Enter')
        chooser.value.set_files(file)
    else:
        page.locator('#file').set_input_files(file)
    expected = Path(file['name']).stem + '.svg' if file['name'].endswith(('.dxf', '.pdf')) else file['name']
    page.wait_for_function("(n)=>document.querySelector('#dropText').textContent===n", arg=expected, timeout=20000)
    page.wait_for_function("()=>document.querySelector('#thumb').naturalWidth>0", timeout=20000)
    ready(page)
    return state(page)


def download(page, selector='#download'):
    if selector != '#download' and page.locator('#moreDl').get_attribute('open') is None:
        page.locator('#moreDl summary').click()
    with page.expect_download(timeout=30000) as result:
        page.locator(selector).click()
    file = result.value
    assert not file.failure()
    return file.suggested_filename, Path(file.path()).read_bytes()


def check_svg(data):
    doc = ET.fromstring(data)
    assert doc.tag == ns + 'svg'
    dims = []
    for attr in ('width', 'height'):
        value = doc.get(attr)
        assert value.endswith('mm')
        size = float(value.removesuffix('mm'))
        assert 0 < size <= 401
        dims.append(size)
    assert [float(x) for x in doc.get('viewBox').split()[2:]] == dims
    assert doc.findall('.//' + ns + 'path') or doc.findall('.//' + ns + 'image')
    for path in doc.findall('.//' + ns + 'path'):
        assert 'NaN' not in path.get('d', '') and 'Infinity' not in path.get('d', '')
    return doc


try:
    with sync_playwright() as pw:
        launch = {'headless': True, 'args': ['--no-sandbox', '--disable-dev-shm-usage']}
        if os.environ.get('CHROMIUM_PATH'):
            launch['executable_path'] = os.environ['CHROMIUM_PATH']
        browser = pw.chromium.launch(**launch)
        page = browser.new_page(viewport={'width':1280,'height':900}, accept_downloads=True, service_workers='block')
        errors, blocked = [], []
        page.on('pageerror', lambda error: errors.append(str(error)))

        def local_only(route):
            url = route.request.url
            if url.startswith(origin) or url.startswith(('blob:', 'data:')):
                route.continue_()
            else:
                blocked.append(url)
                route.abort()

        page.route('**/*', local_only)
        page.goto(origin, wait_until='domcontentloaded')
        page.locator('[data-dashboard-mode="workshop"]').click()
        page.locator('#sourceTab-image').click()
        page.locator('[data-mode="cutout"]').click()
        page.wait_for_timeout(500)
        assert page.locator('#toast').get_attribute('role') == 'status'
        assert page.locator('#toast').get_attribute('aria-live') == 'polite'
        results = {'browser': browser.version, 'valid': [], 'rejected': [], 'roundtrip': []}
        for i, file in enumerate(valid):
            info = accepted(page, file, keyboard=i == 0)
            name, data = download(page)
            doc = check_svg(data)
            assert Path(file['name']).stem in name, (file['name'], name)
            assert doc.find(".//" + ns + "g[@id='cut']") is not None
            results['valid'].append({'file':file['name'], 'decoded_px':info['natural'], 'svg_bytes':len(data)})

        # A real browser canvas also renders Photo engrave as embedded raster.
        accepted(page, valid[0])
        page.locator('[data-mode="photo"]').click()
        ready(page)
        _, image_svg = download(page)
        doc = check_svg(image_svg)
        assert b'data:image/png;base64,' in image_svg, 'photo engraving must embed decoded image'
        results['photo_engrave_bytes'] = len(image_svg)
        page.locator('[data-mode="cutout"]').click()
        ready(page)
        _, prior = download(page)
        for file, message in invalid:
            before = state(page)
            page.locator('#file').set_input_files(file)
            page.wait_for_function("(m)=>document.querySelector('#toast').textContent.includes(m)", arg=message, timeout=10000)
            assert before == state(page), ('rejection must not change or disable previous design', file['name'])
            results['rejected'].append(file['name'])
        _, after = download(page)
        assert prior == after, 'all rejected uploads retain byte-identical prior SVG'

        # Native file choosers may not fire change when the same path is
        # selected again. Correct a broken local file in place and reselect it.
        with TemporaryDirectory() as tmp:
            retry = Path(tmp) / 'retry.png'
            retry.write_bytes(b'broken file')
            page.locator('#file').set_input_files(retry)
            page.wait_for_function("()=>document.querySelector('#toast').textContent.includes('could not be opened')", timeout=10000)
            assert page.locator('#file').input_value() == ''
            retry.write_bytes(png)
            page.locator('#file').set_input_files(retry)
            page.wait_for_function("()=>document.querySelector('#dropText').textContent==='retry.png'", timeout=10000)
            ready(page)
            assert state(page)['natural'] == [240, 160]
            assert page.locator('#file').input_value() == ''
            results['same_path_retry'] = 'accepted after repair'

        # SVG/DXF files exported from this design can reopen in Picture mode.
        # This is raster retracing, not a claim of lossless CAD geometry.
        for selector, mime in [('#download','image/svg+xml'),('#saveDxf','application/dxf')]:
            name, data = download(page, selector)
            if mime == 'application/dxf':
                assert b'AC1009' in data and b'CUT' in data
            roundtrip = payload('rt-' + name, mime, data)
            accepted(page, roundtrip)
            _, exported = download(page)
            check_svg(exported)
            results['roundtrip'].append({'file': name, 'retraced_svg_bytes': len(exported)})

        # Same native input in the vector library retains the imported CAD/PDF
        # millimetre dimensions and normalized vector paths rather than tracing.
        prior_count = state(page)['library']
        files = [payload('library-cad.dxf','application/dxf',dxf),
                 payload('library-pdf.pdf','application/pdf',vector_pdf()),
                 payload('library-svg.svg','image/svg+xml',svg)]
        page.locator('#svgFiles').set_input_files(files)
        page.wait_for_function("(n)=>JSON.parse(sessionStorage.getItem('laser-svg-maker-svgs')||'[]').length===n",
                               arg=prior_count+3, timeout=20000)
        stored = page.evaluate("JSON.parse(sessionStorage.getItem('laser-svg-maker-svgs'))")
        by_name = {x['name']:x for x in stored}
        for name, expected in [('library-cad', (40,30)), ('library-pdf',(42.333,28.222))]:
            original = ET.fromstring(by_name[name]['raw'])
            dims = tuple(float(original.get(k).removesuffix('mm')) for k in ('width','height'))
            assert all(abs(a-b)<0.02 for a,b in zip(dims,expected)), (name,dims)
            assert by_name[name]['d']
        assert by_name['library-svg']['d']
        results['vector_library'] = ['library-cad', 'library-pdf', 'library-svg']

        # Merge uses the same file preflight and must not interrupt a working
        # project when native decoding rejects a second upload.
        page.locator('#sourceTab-project').click()
        ready(page)
        page.locator('#mergeFile').set_input_files(payload('merge.png','image/png',png))
        page.wait_for_function("()=>document.querySelector('#mergeName').textContent==='merge.png'",timeout=20000)
        ready(page)
        unchanged = state(page)
        merge_thumb = page.locator('#mergeThumb').get_attribute('src')
        page.locator('#mergeFile').set_input_files(payload('rejected-merge.jpg','image/jpeg',b'invalid'))
        page.wait_for_function("()=>document.querySelector('#toast').textContent.includes('could not be opened')",timeout=10000)
        assert unchanged == state(page)
        assert merge_thumb == page.locator('#mergeThumb').get_attribute('src')
        results['merge_rejection'] = 'preserved'

        assert not errors, errors
        assert not blocked, blocked
        results['page_errors'] = errors
        results['external_requests'] = blocked
        print(json.dumps(results, ensure_ascii=False, indent=2))
        browser.close()
finally:
    server.shutdown()
