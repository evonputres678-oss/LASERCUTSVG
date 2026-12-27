"""Native local-browser editable project file round trips; no cloud or laser."""
import json
import os
import socket
import subprocess
import time
import urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

repo=Path(__file__).resolve().parent.parent
with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
origin=f'http://127.0.0.1:{port}'
server=subprocess.Popen(['node','serve.mjs'],cwd=repo,env={**os.environ,'PORT':str(port)},stdout=subprocess.DEVNULL)

def wait_preview(page):
    # Finalize any focused native text edit first. Its blur/change event starts
    # a fresh revision and must settle before clicking a disabled-while-building export.
    page.evaluate("document.activeElement?.matches('input,textarea,select') && document.activeElement.blur()")
    page.wait_for_function("document.querySelector('#preview > svg') && !document.querySelector('#downloadBundle').disabled && !document.querySelector('#downloadEditable').disabled",timeout=60000)
    page.wait_for_timeout(1800)
    page.wait_for_function("document.querySelector('#preview > svg') && !document.querySelector('#downloadBundle').disabled && !document.querySelector('#downloadEditable').disabled",timeout=60000)

def download(page,selector):
    if selector=='#downloadEditable' and page.locator('#moreDl').get_attribute('open') is None:
        page.locator('#moreDl summary').click()
    try:
        with page.expect_download(timeout=15000) as pending:
            page.locator(selector).click()
    except Exception:
        print('download failure',selector,page.locator('#toast').inner_text(),page.locator('#busy').get_attribute('hidden'),page.locator('#preview').get_attribute('aria-busy'),flush=True)
        raise
    item=pending.value
    return item.suggested_filename,Path(item.path()).read_bytes()

def sheets(page):
    # Compare the actual individual SVG exports, in sheet order. This also
    # avoids conflating ZIP writer startup with editable-settings restoration.
    if not page.locator('#sheetSeg').is_visible():return [download(page,'#download')[1]]
    selectors=page.locator('#sheetSeg button[data-i]').all()
    indexes=[b.get_attribute('data-i') for b in selectors if int(b.get_attribute('data-i'))>=0]
    if not indexes:return [download(page,'#download')[1]]
    data=[]
    for i in indexes:
        page.locator(f'#sheetSeg button[data-i="{i}"]').click()
        data.append(download(page,'#download')[1])
    return data

def file_open(page,data,picker=False):
    payload={'name':'design.laser-project.json','mimeType':'application/json','buffer':data}
    if picker:
        action='tap' if page.viewport_size['width']<700 else 'click'
        if not page.locator('#openEditable').is_visible():
            getattr(page.locator('#toolsBtn'),action)()
        with page.expect_file_chooser() as opened:
            getattr(page.locator('#openEditable'),action)()
        opened.value.set_files(payload)
    else:page.locator('#editableFile').set_input_files(payload)

def backup(page):
    name,data=download(page,'#downloadEditable')
    assert name.endswith('.laser-project.json')
    obj=json.loads(data)
    assert obj['format']=='lasercutsvg-editable' and obj['version']==1
    assert not set(obj['settings']).intersection({'pinUrl','prompt','mergeMine','jobNotes','machine','lzCutF','lzCutP','lzMaterial','csP','heightOut'})
    return data,obj

def setup(page):
    page.goto(origin+'/',wait_until='domcontentloaded')
    page.wait_for_selector('#showcase .shcard img',timeout=30000)
    wait_preview(page)

def set_field(page,selector,value):
    field=page.locator(selector)
    # Exercise normal editor field events; hidden settings may be assigned
    # with input event in the test, without touching geometry internals.
    field.evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));}",value)

def expect_open(page,data,source,picker=False):
    file_open(page,data,picker)
    page.wait_for_function("(src)=>document.querySelector('[data-src='+src+']').getAttribute('aria-selected')==='true'",arg=source)
    page.wait_for_function("document.querySelector('#toast').textContent.includes('Editable project opened.')")
    wait_preview(page)

def reject_unchanged(page,data,msg):
    before=page.locator('#preview > svg').evaluate('el=>el.outerHTML')
    field=page.locator('#width').input_value()
    file_open(page,data)
    page.wait_for_function("(m)=>document.querySelector('#toast').textContent===m",arg=msg)
    page.wait_for_timeout(300)
    assert page.locator('#preview > svg').evaluate('el=>el.outerHTML')==before
    assert page.locator('#width').input_value()==field
    assert page.locator('#preview').get_attribute('aria-busy')=='false'

try:
    for _ in range(100):
        try:
            with urllib.request.urlopen(origin,timeout=1):break
        except OSError:time.sleep(.05)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
        a=browser.new_page(viewport={'width':1440,'height':1000},accept_downloads=True)
        errors=[];a.on('pageerror',lambda e:errors.append(str(e)))
        a.on('console',lambda msg:print('console',msg.text,flush=True) if msg.type=='error' else None)
        # Legacy migration must preserve other origin data in the actual app.
        a.add_init_script("""localStorage.setItem('laser-svg-maker-v1','legacy-private'); localStorage.setItem('unrelated-app-data','preserve'); localStorage.setItem('laser-dashboard-mode','gallery');""")
        setup(a)
        assert a.evaluate("localStorage.getItem('laser-svg-maker-v1')===null && localStorage.getItem('unrelated-app-data')==='preserve'")
        a.locator('[data-src=text]').click()
        while a.locator('#lines .line').count()>1:a.locator('#lines .ldel').last.click()
        a.locator('#lines .ltext').first.fill('Editable Alpha')
        a.locator('#addLine').click()
        a.locator('#lines .ltext').last.fill('مرحبا')
        set_field(a,'#width','157')
        set_field(a,'#lineGap','12')
        set_field(a,'#border','rounded')
        set_field(a,'#cornerMM','9')
        set_field(a,'#jobNotes','PRIVATE JOB NOTE')
        set_field(a,'#pinUrl','https://private.example/input')
        set_field(a,'#wkLine1','UNRELATED WORKSHOP TEXT')
        wait_preview(a)
        print('text preview ready',a.locator('#downloadBundle').is_visible(),a.locator('#downloadEditable').is_enabled(),a.locator('#stats').inner_text(),flush=True)
        text_svg=sheets(a)
        text_data,text_obj=backup(a)
        assert b'PRIVATE JOB NOTE' not in text_data and b'private.example' not in text_data and b'UNRELATED WORKSHOP TEXT' not in text_data
        assert text_obj['source']=='text' and len(text_obj['lines'])==2
        print('text backup',len(text_data),text_obj['lines'],flush=True)
        # New browser context proves the backup doesn't rely on session state.
        b=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,accept_downloads=True)
        b.on('pageerror',lambda e:errors.append(str(e)))
        setup(b)
        set_field(b,'#lzCutF','999')
        set_field(b,'#lzCutP','12')
        set_field(b,'#jobNotes','existing note')
        wait_preview(b)
        expect_open(b,text_data,'text',picker=True)
        assert sheets(b)==text_svg,'text SVG differs after reopening'
        assert b.locator('#lzCutF').input_value()=='999' and b.locator('#lzCutP').input_value()=='12'
        assert b.locator('#jobNotes').input_value()=='existing note'
        assert b.evaluate('document.documentElement.scrollWidth')==390
        print('text multi-line RTL round-trip and machine privacy passed',flush=True)
        invalid='Invalid editable project file.'
        def altered(change):
            obj=json.loads(text_data)
            change(obj)
            return json.dumps(obj).encode()
        for bad,msg in [
            (b'{not JSON',invalid),
            (altered(lambda d:d.update(extra='unknown')),invalid),
            (altered(lambda d:d.update(version=99)),'Unsupported editable project format or version.'),
            (altered(lambda d:d['settings'].update(lzCutP='100')),invalid),
            (altered(lambda d:d['settings'].update(__proto__={'danger':1})),invalid),
            (altered(lambda d:d['settings'].update(width='10000000')),invalid),
            (altered(lambda d:d['settings'].update(motif='my:external')),invalid),
            (altered(lambda d:d['lines'][0].update(font='missing')),invalid),
            (altered(lambda d:d['lines'][0].update(text='<script>bad</script>')),invalid),
            (altered(lambda d:d['settings'].pop('width')),invalid),
            (b'x'*(128*1024+1),'Editable project file is too large.'),
        ]:
            reject_unchanged(b,bad,msg)
        print('malformed, unknown, version, private settings, prototype, range, custom asset, font, markup, missing and oversized rejected without preview mutation',flush=True)
        # Gallery presets + customized dependent workshop fields.
        a.locator('#shQ').fill('cable station')
        a.locator('#shQ').press('Enter')
        a.locator('.shopen[data-scid=wg4-compact]').click()
        wait_preview(a)
        set_field(a,'#wkSize','8')
        set_field(a,'#wkCount','4')
        set_field(a,'#wkList','USB-C, Camera, Studio, Audio')
        wait_preview(a)
        wk_svg=sheets(a)
        wk_data,wk_obj=backup(a)
        assert wk_obj['settings']['wkKind']=='cablekit'
        assert wk_obj['settings']['wkCount']=='4' and wk_obj['settings']['wkSize']=='8'
        expect_open(b,wk_data,'project')
        assert b.locator('#wkSize').get_attribute('max')=='12'
        assert b.locator('#wkCount').get_attribute('max')=='8'
        assert b.locator('#wkShape').input_value()==wk_obj['settings']['wkShape']
        assert sheets(b)==wk_svg,'workshop SVG differs after reopening'
        reject_unchanged(b, json.dumps({**wk_obj,'settings':{**wk_obj['settings'],'wkShape':'risercards'}}).encode(), invalid)
        print('gallery workshop preset + dependent dimensions + all SVG sheets round-trip passed',flush=True)
        a.locator('#wkKind').select_option('drawerdivider')
        a.locator('#wkShape').select_option('dividerwidefront')
        set_field(a,'#wkSize','274.5')
        set_field(a,'#wkDrawerDepth','218.5')
        set_field(a,'#wkDrawerHeight','42.5')
        set_field(a,'#wkDrawerRows','4')
        set_field(a,'#wkCount','5')
        wait_preview(a)
        divider_svg=sheets(a); divider_data,divider_obj=backup(a)
        assert all(k in divider_obj['settings'] for k in ('wkDrawerDepth','wkDrawerHeight','wkDrawerRows'))
        expect_open(b,divider_data,'project')
        for id,val in [('wkSize','274.5'),('wkDrawerDepth','218.5'),('wkDrawerHeight','42.5'),('wkDrawerRows','4'),('wkCount','5')]:
            assert b.locator('#'+id).input_value()==val
        assert sheets(b)==divider_svg,'drawer divider measurements lost'
        incomplete=json.loads(divider_data);incomplete['settings'].pop('wkDrawerDepth')
        reject_unchanged(b,json.dumps(incomplete).encode(),invalid)
        print('new measured drawer divider, every dependent field and SVG sheet matched',flush=True)
        # Remaining workshop kinds exercise both dynamic choice fields and
        # variants without a shape/count. Each must restore its own SVGs.
        for kind in ['guestbook','earrings','tokens','picks','wine','trophy','wreath','bowtie','pantry','pegdisplay','labelrail','tierdisplay','handloom']:
            a.locator('#wkKind').select_option(kind)
            if kind=='guestbook':set_field(a,'#wkCount','3')
            if kind=='tokens':set_field(a,'#wkCount','3')
            if kind=='wreath':set_field(a,'#wkCount','10')
            wait_preview(a)
            expected=sheets(a); kdata,kobj=backup(a)
            assert kobj['settings']['wkKind']==kind
            if kind in ['guestbook','earrings','picks','wine','wreath','bowtie']:
                assert 'wkShape' not in kobj['settings']
            if kind in ['earrings','picks','wine','trophy','bowtie','pantry']:
                assert 'wkCount' not in kobj['settings']
            expect_open(b,kdata,'project')
            assert sheets(b)==expected,f'workshop {kind} mismatch'
            print('workshop kind',kind,'all sheets matched',len(expected),flush=True)
        # Ordinary box project, selected via editor, includes material fit.
        a.locator('[data-src=project]').click()
        a.locator('#project').select_option('box')
        a.locator('#boxStyle').select_option('drawer')
        set_field(a,'#boxL','118')
        set_field(a,'#boxW','85')
        set_field(a,'#boxH','64')
        set_field(a,'#matT','4')
        set_field(a,'#kerf','0.15')
        set_field(a,'#projText1','Drawer test')
        wait_preview(a)
        box_svg=sheets(a)
        box_data,box_obj=backup(a)
        expect_open(b,box_data,'project')
        assert b.locator('#matT').input_value()=='4' and b.locator('#boxStyle').input_value()=='drawer'
        assert sheets(b)==box_svg,'box SVG differs after reopening'
        print('box geometry and material fit round-trip passed',flush=True)
        # Every other v1 family has a real representative, not just a schema
        # shape check. Compare every ordinary SVG sheet in a second session.
        family_checks=[
            ('ornament','#ornW','93'),('mandala','#manD','104'),('tree','#treeH','183'),
            ('tissue','#tisL','210'),('jewelry','#jewL','112'),('frame','#frameBorder','24'),
        ]
        for family,field,value in family_checks:
            a.locator('#project').select_option(family)
            set_field(a,field,value)
            wait_preview(a)
            expected=sheets(a); pdata,pobj=backup(a)
            assert pobj['settings']['project']==family
            expect_open(b,pdata,'project')
            assert b.locator(field).input_value()==value
            assert sheets(b)==expected,f'{family} SVG differs after reopening'
            print('project family',family,'all sheets matched',len(expected),flush=True)
        # Restore text, then exercise each remaining non-photo mode.
        expect_open(a,text_data,'text')
        for mode in ['cutout','stencil','score','layered']:
            a.locator('[data-mode='+mode+']').click()
            wait_preview(a)
            expected=sheets(a); mdata,_=backup(a)
            expect_open(b,mdata,'text')
            assert b.locator('[data-mode='+mode+']').evaluate("el=>el.classList.contains('active')")
            assert sheets(b)==expected,f'{mode} SVG differs after reopening'
            print('text mode',mode,'all sheets matched',len(expected),flush=True)
        # Declarative copies and joining are editable; splitting with a
        # manual arrangement is not. Both are exercised using native exports.
        expect_open(a,text_data,'text')
        a.locator('[data-mode=cutout]').click()
        a.locator('#pieceMode').select_option('one')
        set_field(a,'#cpRows','2');set_field(a,'#cpCols','2');set_field(a,'#cpGap','7')
        wait_preview(a)
        copies_svg=sheets(a);copies_data,_=backup(a)
        expect_open(b,copies_data,'text')
        assert b.locator('#cpRows').input_value()=='2' and b.locator('#pieceMode').input_value()=='one'
        assert sheets(b)==copies_svg,'copy/one-piece setting mismatch'
        a.locator('#pieceMode').select_option('two-puzzle')
        wait_preview(a)
        if a.locator('#moreDl').get_attribute('open') is None:a.locator('#moreDl summary').click()
        a.locator('#downloadEditable').click()
        a.wait_for_function("document.querySelector('#toast').textContent==='This design cannot be saved as an editable project. Download SVG or ZIP instead.'")
        print('declarative copies and joining exact; split arrangement refused',flush=True)
        # A manually changed part must not be silently omitted from a backup.
        expect_open(a,text_data,'text')
        a.locator('#editParts').click()
        a.wait_for_selector('#preview > svg g[data-i] path')
        point=a.locator('#preview > svg g[data-i] path').first.evaluate("el=>{const p=el.getPointAtLength(el.getTotalLength()/2),q=new DOMPoint(p.x,p.y).matrixTransform(el.getScreenCTM());return {x:q.x,y:q.y};}")
        a.mouse.click(point['x'],point['y'])
        a.locator('#peRight').click()
        a.locator('#peDone').click()
        wait_preview(a)
        if a.locator('#moreDl').get_attribute('open') is None:a.locator('#moreDl summary').click()
        a.locator('#downloadEditable').click()
        a.wait_for_function("document.querySelector('#toast').textContent==='This design cannot be saved as an editable project. Download SVG or ZIP instead.'")
        expect_open(a,text_data,'text')
        assert sheets(a)==text_svg,'opening backup must restore canonical geometry, not earlier edit'
        print('manual part edit explicitly blocked and backup restores canonical SVG',flush=True)
        # An image cannot silently become an editable backup without its data.
        a.locator('[data-src=image]').click()
        a.locator('#file').set_input_files({'name':'rectangle.svg','mimeType':'image/svg+xml','buffer':b'<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><rect width="80" height="40"/></svg>'})
        wait_preview(a)
        if a.locator('#moreDl').get_attribute('open') is None:a.locator('#moreDl summary').click()
        a.locator('#downloadEditable').click()
        a.wait_for_function("document.querySelector('#toast').textContent==='This design cannot be saved as an editable project. Download SVG or ZIP instead.'")
        print('unsupported picture explicitly blocked',flush=True)
        # Actual localized picker and menu at the narrowest supported layout.
        c=browser.new_page(viewport={'width':320,'height':700},is_mobile=True,has_touch=True,device_scale_factor=1,accept_downloads=True)
        c.on('pageerror',lambda e:errors.append(str(e)))
        setup(c)
        c.locator('.langsw [data-lang=ar]').tap()
        c.wait_for_function("document.documentElement.dir==='rtl'")
        c.wait_for_function("document.querySelector('#openEditable').textContent==='فتح مشروع قابل للتعديل'")
        file_open(c,text_data,picker=True)
        c.wait_for_function("document.querySelector('#toast').textContent==='تم فتح المشروع القابل للتعديل. تحقق من إعدادات الخامة والجهاز قبل القص.'")
        wait_preview(c)
        c.locator('#moreDl summary').tap()
        assert c.locator('#downloadEditable').evaluate("el=>el.firstChild.textContent.trim()")=='تنزيل مشروع قابل للتعديل (.json)'
        assert c.locator('#downloadEditable small').inner_text()=='تنزيل إعدادات التصميم القابلة للتعديل في ملف JSON محلي'
        assert c.evaluate('document.documentElement.scrollWidth')==320
        print('Arabic RTL 320px localized picker and download menu passed',flush=True)
        assert not errors,errors
        browser.close()
finally:
    server.terminate();server.wait(timeout=10)
