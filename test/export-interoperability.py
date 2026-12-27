"""Optional independent geometry audit for exported real-project fixtures.

Generate: EXPORT_AUDIT_DIR=/tmp/laser-interop node test/export-interoperability.mjs
Run:      python test/export-interoperability.py /tmp/laser-interop
Optional: --inkscape-pdf (requires Inkscape CLI and PyMuPDF)
The Python tools are optional test dependencies, not app dependencies.
No LightBurn proprietary application or physical machine is required.
"""
import argparse
import json
import re
import subprocess
from collections import defaultdict
from pathlib import Path
from tempfile import TemporaryDirectory

import ezdxf
from lxml import etree
from svgpathtools import parse_path

parser = argparse.ArgumentParser()
parser.add_argument('directory', type=Path)
parser.add_argument('--inkscape-pdf', action='store_true')
args = parser.parse_args()
root = args.directory.resolve()
ns = {'s': 'http://www.w3.org/2000/svg'}
counts = defaultdict(int)
max_error = 0
max_case = None


def area(points):
    return sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(points,points[1:]+points[:1]))/2


def bbox(points):
    xs = [x for x,y in points]
    ys = [y for x,y in points]
    return min(xs), max(xs), min(ys), max(ys)


metas = sorted(root.glob('*.json'))
assert metas, 'No fixture sheets; run the Node generator with EXPORT_AUDIT_DIR first'
for file in metas:
    base = file.with_suffix('')
    meta = json.loads(file.read_text())
    width, height = meta['W'], meta['H']
    svg = etree.parse(str(base)+'.svg').getroot()
    dxf = ezdxf.readfile(str(base)+'.dxf')
    audit = dxf.audit()
    lightburn = etree.parse(str(base)+'.lbrn2')
    assert not audit.errors and not audit.fixes, (base.name,len(audit.errors),len(audit.fixes))
    assert dxf.dxfversion == 'AC1009', base.name
    # R12 is unitless in standard CAD import; compare coordinates in mm to
    # the SVG's explicit physical dimensions, not a false INSUNITS promise.
    assert abs(float(svg.get('width')[:-2])-width)<.051
    assert abs(float(svg.get('height')[:-2])-height)<.051
    assert list(map(float,svg.get('viewBox').split()))[2:]==[float(svg.get('width')[:-2]),float(svg.get('height')[:-2])]
    layers = defaultdict(list)
    for entity in dxf.modelspace():
        if entity.dxftype() == 'POLYLINE':
            points = [(v.dxf.location.x,height-v.dxf.location.y) for v in entity.vertices]
            closed = entity.is_closed
        elif entity.dxftype() == 'LINE':
            points = [(entity.dxf.start.x,height-entity.dxf.start.y),(entity.dxf.end.x,height-entity.dxf.end.y)]
            closed = False
        else:
            raise AssertionError((base.name,'unexpected entity',entity.dxftype()))
        layers[entity.dxf.layer].append((points,closed))
    lb_layers = defaultdict(list)
    for shape in lightburn.findall('.//Shape'):
        points = [(float(x),height-float(y)) for x,y in re.findall(
            r'V([-+\d.eE]+) ([-+\d.eE]+)c0x1c1x1',shape.findtext('VertList'))]
        primitives = re.findall(r'L(\d+) (\d+)',shape.findtext('PrimList'))
        assert len(points)>=2
        closed = primitives[-1]==(str(len(points)-1),'0')
        expected = [(str(i),str(i+1)) for i in range(len(points)-1)]
        if closed:
            expected.append((str(len(points)-1),'0'))
        assert primitives == expected, (base.name,'broken LightBurn primitive indices')
        lb_layers[int(shape.get('CutIndex'))].append((points,closed))
    for group,index in [('engrave',0),('score',1),('cut',2)]:
        exact = [part for node in svg.xpath(f'.//s:g[@id="{group}"]/s:path',namespaces=ns)
                 for part in parse_path(node.get('d')).continuous_subpaths() if len(part)>0]
        cad, lb = layers[group.upper()], lb_layers[index]
        assert len(exact)==len(cad)==len(lb)==meta[group], (base.name,group,'contour count')
        for k,(shape,(pts,closed),(lb_pts,lb_closed)) in enumerate(zip(exact,cad,lb)):
            assert closed == lb_closed and len(pts)==len(lb_pts)
            assert all(abs(a-c)<.0011 and abs(b-d)<.0011
                       for (a,b),(c,d) in zip(pts,lb_pts)), (base.name,group,k,'DXF/LB vertex mismatch')
            assert abs(complex(*pts[0])-shape.start)<.002, (base.name,group,k,'orientation/start')
            if not closed:
                assert abs(complex(*pts[-1])-shape.end)<.002, (base.name,group,k,'orientation/end')
            error = max(abs(a-b) for a,b in zip(shape.bbox(),bbox(pts)))
            if error>max_error:
                max_error,max_case = error,[base.name,group,k]
            assert error<.15,(base.name,group,k,'exact SVG vs polyline mm bounds',error)
            if closed and shape.isclosed():
                try:
                    exact_area = shape.area()
                except AssertionError:
                    # An area integral may be ambiguous for self-intersection.
                    exact_area = 0
                poly_area = area(pts)
                if abs(exact_area)>.05 and abs(poly_area)>.05:
                    assert exact_area*poly_area>0,(base.name,group,k,'winding mismatch')
            counts[group]+=1

combined = sorted(root.glob('*-combined.svg'))
for file in combined:
    ids = etree.parse(str(file)).xpath('//@id')
    assert len(set(ids)) == len(ids),(file.name,'duplicate combined SVG IDs')

result = {'sheets':len(metas),'contours':dict(counts),'combined':len(combined),
          'max_exact_svg_vs_polyline_mm':max_error,'max_case':max_case}
if args.inkscape_pdf:
    import fitz
    pdf_results = []
    with TemporaryDirectory() as tmp:
        # Real geometry converted by an independent SVG editor: verify
        # physical PDF page size and vector-only drawing, not app PDF claims.
        for name in ['nx2-qr-cafe-1','tg2-favor-1','bx-crate-1']:
            svg_file = root/(name+'.svg')
            if not svg_file.exists():
                continue
            destination = Path(tmp)/(name+'.pdf')
            subprocess.run(['inkscape','--export-area-page','--export-type=pdf',
                            '--export-filename='+str(destination),str(svg_file)],
                           check=True,capture_output=True)
            doc = fitz.open(destination)
            page = doc[0]
            svg = etree.parse(str(svg_file)).getroot()
            ww, hh = float(svg.get('width')[:-2]),float(svg.get('height')[:-2])
            assert abs(page.rect.width*25.4/72-ww)<.02
            assert abs(page.rect.height*25.4/72-hh)<.02
            assert page.get_drawings() and not page.get_images()
            pdf_results.append({'svg':name,'width_mm':ww,'height_mm':hh,
                                'vector_drawings':len(page.get_drawings())})
            doc.close()
    result['inkscape_reference_pdf'] = pdf_results
print(json.dumps(result,indent=2))
