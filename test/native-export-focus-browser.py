"""Real browser regression for a focused text/number edit and first export.
Optional: CHROMIUM_PATH=/path/to/chromium python test/native-export-focus-browser.py
Add --baseline --repo /path/to/old/checkout to demonstrate old behavior.
No network service or connected laser is used.
"""
import argparse
import hashlib
import io
import json
import os
import socket
import subprocess
import time
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright, TimeoutError

parser=argparse.ArgumentParser()
parser.add_argument('--repo',type=Path,default=Path(__file__).resolve().parent.parent)
parser.add_argument('--baseline',action='store_true')
args=parser.parse_args()
repo=args.repo.resolve()
with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
origin=f'http://127.0.0.1:{port}/'
server=subprocess.Popen(['node','serve.mjs'],cwd=repo,env={**os.environ,'PORT':str(port)},stdout=subprocess.DEVNULL)

def ready(page):
    page.wait_for_function("document.querySelector('#preview > svg') && !document.querySelector('#download').disabled && document.querySelector('#preview').getAttribute('aria-busy')==='false'",timeout=60000)
    # Full-quality quiet refinement follows the first look.
    page.wait_for_timeout(1800)
    page.wait_for_function("document.querySelector('#preview > svg') && !document.querySelector('#download').disabled && document.querySelector('#preview').getAttribute('aria-busy')==='false'",timeout=60000)

def audit(page):
    page.evaluate("""()=>{
        window._focusAuditObserver?.disconnect();
        if(!window._focusAuditListener){
          window._focusAuditListener=e=>{
            if(!window._focusAudit)return;
            const t=e.target;window._focusAudit.events.push({type:e.type,id:t.id||'',className:typeof t.className==='string'?t.className:'',trusted:e.isTrusted,value:'value' in t?t.value:null});
          };
          for(const type of ['input','change','focusout','click'])document.addEventListener(type,window._focusAuditListener,true);
        }
        window._focusAudit={busy:[],events:[]};
        const preview=document.querySelector('#preview');
        window._focusAuditObserver=new MutationObserver(ms=>{
          for(const m of ms)window._focusAudit.busy.push({old:m.oldValue,now:preview.getAttribute('aria-busy')});
        });
        window._focusAuditObserver.observe(preview,{attributes:true,attributeFilter:['aria-busy'],attributeOldValue:true});
    }""")

def audit_result(page):
    page.wait_for_timeout(250)
    return page.evaluate("window._focusAudit")

def saw_rebuild(result):
    # A busy=true mutation indicates design invalidated; quiet full refinement
    # may set false again without making a new input revision.
    return any(x['now']=='true' or x['old']=='true' for x in result['busy'])

def choose_menu(page):
    if page.locator('#moreDl').get_attribute('open') is None:
        page.locator('#moreDl summary').click()

def check_file(name,data,selector,text=None):
    if selector=='#download':
        assert name.endswith('.svg') and ET.fromstring(data).tag.endswith('svg')
    elif selector=='#downloadBundle':
        assert name.endswith('.zip')
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            assert z.testzip() is None and 'manifest.json' in z.namelist()
            assert any(n.endswith('.svg') for n in z.namelist())
    elif selector=='#savePdf':
        assert name.endswith('.pdf') and data.startswith(b'%PDF-')
    elif selector=='#downloadEditable':
        assert name.endswith('.laser-project.json')
        obj=json.loads(data)
        assert obj['format']=='lasercutsvg-editable' and obj['version']==1
        assert any(line['text']==text for line in obj['lines'])
    return {'name':name,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}

def download(page,selector,text=None,touch=False,timeout=10000):
    try:
        with page.expect_download(timeout=timeout) as pending:
            if touch:page.locator(selector).tap()
            else:page.locator(selector).click()
        d=pending.value
        return check_file(d.suggested_filename,Path(d.path()).read_bytes(),selector,text)
    except TimeoutError:
        return None

def focus_case(page,field,selector,value,touch=False):
    if selector in ('#savePdf','#downloadEditable'):
        choose_menu(page)
    f=page.locator(field)
    f.fill(value)
    ready(page)
    assert f.evaluate("el=>document.activeElement===el"),'the edit must still have focus'
    if selector in ('#savePdf','#downloadEditable'):
        assert page.locator('#moreDl').get_attribute('open') is not None,'menu must remain open while keyboard focus is elsewhere'
    audit(page)
    first=download(page,selector,value,touch,timeout=5000 if args.baseline else 15000)
    result=audit_result(page)
    has_change=any(e['type']=='change' and e['trusted'] and e['value']==value for e in result['events'])
    assert has_change,(field,selector,result)
    record={'field':field,'export':selector,'first_click_downloaded':first is not None,'duplicate_rebuild':saw_rebuild(result),'native_change':has_change,'file':first}
    if args.baseline:
        # Old code can disable the button between pointerdown and click.
        if first is None:
            ready(page)
            if selector in ('#savePdf','#downloadEditable'):choose_menu(page)
            second=download(page,selector,value,touch)
            assert second is not None
            record['second_click_downloaded']=True
            record['second_click_file']=second
    else:
        assert first is not None and not record['duplicate_rebuild'],(record,result)
    print(json.dumps(record,ensure_ascii=False),flush=True)
    return record

def setup(browser,width=1440):
    mobile=width<700
    page=browser.new_page(viewport={'width':width,'height':844 if mobile else 1000},device_scale_factor=1,
                          is_mobile=mobile,has_touch=mobile,accept_downloads=True)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(origin,wait_until='domcontentloaded')
    page.wait_for_selector('#showcase .shcard img',timeout=30000)
    page.locator('[data-src=text]').click()
    while page.locator('#lines .line').count()>1:page.locator('#lines .ldel').last.click()
    page.locator('#lines .ltext').first.fill('Focus test')
    page.locator('#lines .ltext').first.press('Tab')
    ready(page)
    return page,errors

try:
    for _ in range(100):
        try:
            with urllib.request.urlopen(origin,timeout=1):break
        except OSError:time.sleep(.05)
    with sync_playwright() as p:
        launch={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage']}
        if os.environ.get('CHROMIUM_PATH'):launch['executable_path']=os.environ['CHROMIUM_PATH']
        browser=p.chromium.launch(**launch)
        page,errors=setup(browser)
        records=[]
        for selector,value in [('#download','Native SVG'),('#downloadBundle','Native ZIP'),('#savePdf','Native PDF'),('#downloadEditable','Native JSON')]:
            records.append(focus_case(page,'#lines .ltext',selector,value))
        records.append(focus_case(page,'#width','#download','177'))
        if args.baseline:
            assert any(not r['first_click_downloaded'] and r['duplicate_rebuild'] for r in records),records
            assert not errors,errors
            browser.close()
        else:
            # A new genuine input must still invalidate the old preview
            # immediately. A disabled native button cannot export stale bytes.
            field=page.locator('#lines .ltext')
            downloads=[];page.on('download',lambda d:downloads.append(d.suggested_filename))
            field.fill('Fresh revision')
            assert page.locator('#download').is_disabled()
            assert page.locator('#preview').get_attribute('aria-busy')=='true'
            page.locator('#download').evaluate('el=>el.click()')
            assert not downloads
            ready(page)
            assert download(page,'#download') is not None
            print('PASS genuine pending edit still blocks old SVG',flush=True)
            # A programmatic change without native input is still a new
            # request (the app uses synthetic change in several workflows).
            page.locator('#width').evaluate("el=>{el.value='188';el.dispatchEvent(new Event('change',{bubbles:true}));}")
            assert page.locator('#download').is_disabled()
            ready(page)
            assert page.locator('#width').input_value()=='188'
            # Undo retains the preceding real setting.
            page.locator('#width').fill('199')
            ready(page)
            page.locator('#width').press('Tab')
            page.wait_for_timeout(200)
            page.locator('#undoBtn').click()
            ready(page)
            assert page.locator('#width').input_value()=='188'
            print('PASS genuine synthetic change and undo',flush=True)
            # Some browser controls can normalize or alter the value on
            # commit. If a new value arrives at trusted change (without an
            # intervening input event), the previous marker must not hide it.
            number=page.locator('#width')
            number.fill('202')
            ready(page)
            audit(page)
            number.evaluate("el=>el.value='203'")
            number.press('Tab')
            commit=audit_result(page)
            assert any(e['type']=='change' and e['trusted'] and e['value']=='203' for e in commit['events']),commit
            assert saw_rebuild(commit),commit
            ready(page)
            assert number.input_value()=='203'
            print('PASS different committed value still requests a new revision',flush=True)
            # Keyboard commits native text without an unnecessary rebuild.
            field.fill('Keyboard focus')
            ready(page)
            audit(page)
            field.press('Tab')
            keyboard=audit_result(page)
            assert any(e['type']=='change' and e['trusted'] for e in keyboard['events'])
            assert not saw_rebuild(keyboard),keyboard
            print('PASS keyboard Tab commits without rebuild',flush=True)
            # A native select still refreshes dependent project controls;
            # project textarea blur uses the same narrow deduplication.
            page.locator('[data-src=project]').click()
            page.locator('#project').select_option('workshop')
            page.locator('#wkKind').select_option('drawerdivider')
            assert page.locator('#wkDrawerDepth').is_visible()
            page.locator('#wkKind').select_option('cablekit')
            assert page.locator('#wkDrawerDepth').is_hidden()
            assert page.locator('#wkSize').get_attribute('max')=='12'
            records.append(focus_case(page,'#wkList','#download','USB-C, Camera, Audio'))
            assert not errors,errors
            page.close()
            mobile,merrors=setup(browser,390)
            records.append(focus_case(mobile,'#lines .ltext','#download','Mobile touch',touch=True))
            assert mobile.evaluate('document.documentElement.scrollWidth')==390
            assert not merrors,merrors
            mobile.close()
            browser.close()
            print('PASS all native first-click exports, project fields and mobile touch',flush=True)
finally:
    server.terminate();server.wait(timeout=10)
