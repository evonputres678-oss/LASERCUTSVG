"""Generate independent, original vector PDF fixtures (optional test tooling).

Requires ReportLab and PyMuPDF only to regenerate the small fixtures. The
normal JS regression uses the checked-in deterministic PDFs and expected
bounds. Both contain only simple geometric drawings.
"""
import json
from pathlib import Path

import fitz
from reportlab import rl_config
from reportlab.pdfgen import canvas

root = Path(__file__).resolve().parent / 'samples'
rl_config.useA85 = 1


def start(name):
    c = canvas.Canvas(str(root / (name + '.pdf')), pagesize=(200, 150),
                      invariant=1, pageCompression=1)
    c.setTitle('Synthetic vector import fixture')
    c.setStrokeColorRGB(1, 0, 0)
    return c


c = start('reportlab-ascii85-vector')
c.rect(10, 15, 80, 45, stroke=1, fill=0)
c.saveState()
c.translate(110, 20)
c.rotate(30)
c.rect(0, 0, 20, 10, stroke=1, fill=0)
c.restoreState()
c.save()

c = start('reportlab-ascii85-forms')
c.beginForm('Tile', 0, 0, 40, 20)
c.rect(0, 0, 40, 20, stroke=1, fill=0)
c.rect(5, 5, 10, 10, stroke=1, fill=0)
c.endForm()
c.saveState()
c.translate(15, 25)
c.scale(1.5, 1.5)
c.doForm('Tile')
c.restoreState()
c.saveState()
c.translate(130, 50)
c.rotate(90)
c.doForm('Tile')
c.restoreState()
c.save()

expected = {}
for name in ('reportlab-ascii85-vector', 'reportlab-ascii85-forms'):
    with fitz.open(root / (name + '.pdf')) as doc:
        page = doc[0]
        drawings = page.get_drawings()
        bounds = fitz.Rect(drawings[0]['rect'])
        for drawing in drawings[1:]:
            bounds.include_rect(drawing['rect'])
        # Verify the independent producer really used the advertised chain.
        refs = page.get_contents() + [x[0] for x in page.get_xobjects()]
        for ref in refs:
            filters = doc.xref_object(ref)
            assert '/ASCII85Decode' in filters and '/FlateDecode' in filters, filters
        expected[name] = {'widthMM': bounds.width * 25.4/72,
                          'heightMM': bounds.height * 25.4/72,
                          'closedCount': len(drawings)}
print(expected)
(root / 'reportlab-ascii85-expected.json').write_text(
    json.dumps(expected, indent=2) + '\n', encoding='utf8')
