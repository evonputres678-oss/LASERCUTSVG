"""Real-browser regression and timing checks for the gallery and workspace.

Optional: Python playwright and a local Chromium executable. No network/API/laser
connection is required. Example: CHROMIUM_PATH=/tmp/chromium python test/gallery-workflow-browser.py
Use --baseline --repo /path/to/baseline to collect comparison metrics without
expecting the new behavior. Output is JSON; timings vary by device.
"""
import argparse
import hashlib
import json
import os
import socket
import subprocess
import time
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--repo', type=Path, default=Path(__file__).resolve().parent.parent)
parser.add_argument('--baseline', action='store_true')
args = parser.parse_args()
repo = args.repo.resolve()
browser_path = os.environ.get('CHROMIUM_PATH')
with socket.socket() as sock:
    sock.bind(('127.0.0.1', 0))
    port = sock.getsockname()[1]
server = subprocess.Popen(['node', 'serve.mjs'], cwd=repo,
                          env={**os.environ, 'PORT': str(port)}, stdout=subprocess.DEVNULL)
origin = f'http://127.0.0.1:{port}/'
for _ in range(100):
    try:
        with urllib.request.urlopen(origin, timeout=1) as response:
            if response.status == 200:
                break
    except OSError:
        time.sleep(.05)
else:
    server.terminate()
    raise RuntimeError('Local server not ready')

results = {}

def ready_gallery(page):
    page.wait_for_selector('#showcase .shcard img', timeout=20000)
    page.wait_for_function("document.querySelector('#shCount, .shcount')?.textContent?.length > 0")
    page.wait_for_timeout(750)

def query(page, text, enter=False):
    page.evaluate("""({text,enter}) => {
      const q=document.querySelector('#shQ'); q.focus(); q.value=text;
      window._queryStarted=performance.now();
      q.dispatchEvent(new InputEvent('input',{bubbles:true,data:text}));
      if(enter) q.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,key:'Enter'}));
    }""", {'text': text, 'enter': enter})
    page.wait_for_function("(text)=>document.querySelector('.fsum b')?.textContent===text", arg=text, timeout=8000)
    return page.evaluate("performance.now()-window._queryStarted")

def observe_churn(page):
    page.evaluate("""() => {
      window._churnObserver?.disconnect();
      window._churn = {added:0,removed:0,records:0};
      const count = n=>n.nodeType===1 ? 1+n.querySelectorAll('*').length : 0;
      window._churnObserver = new MutationObserver(list=>{
        for(const m of list){
          window._churn.added += [...m.addedNodes].reduce((a,n)=>a+count(n),0);
          window._churn.removed += [...m.removedNodes].reduce((a,n)=>a+count(n),0);
          window._churn.records++;
        }
      });
      window._churnObserver.observe(document.querySelector('#showcase'),{childList:true,subtree:true});
      window._oldSearch=document.querySelector('#shQ');
      window._oldCard=document.querySelector('.shcard');
      window._oldFavorite=document.querySelector('[data-shfav]');
    }""")

def churn(page):
    return page.evaluate("""() => ({...window._churn,
     sameSearch:window._oldSearch===document.querySelector('#shQ'),
     sameCard:window._oldCard===document.querySelector('.shcard'),
     sameFavorite:window._oldFavorite===document.querySelector('[data-shfav]'),
     searchFocused:document.activeElement===document.querySelector('#shQ'),
     favoriteFocused:document.activeElement===document.querySelector('[data-shfav]')})""")

def pick_category(page, category):
    page.locator(f'#showcase [data-shcat="{category}"]').click()
    page.wait_for_function("(k)=>[...document.querySelectorAll('[data-shcat]')].find(b=>b.dataset.shcat===k)?.getAttribute('aria-pressed')==='true'", arg=category)

def wait_preview(page):
    page.wait_for_function("!document.querySelector('#download').disabled && document.querySelector('#preview > svg') && !document.querySelector('#dlSize').hidden", timeout=60000)
    page.wait_for_timeout(1800)
    page.wait_for_function("!document.querySelector('#download').disabled && document.querySelector('#preview > svg')", timeout=60000)

def check_width(page, width):
    page.wait_for_timeout(400)
    measured = page.evaluate('document.documentElement.scrollWidth')
    if not args.baseline:
        assert measured <= width + 1, (width, measured)
    return measured

try:
    with sync_playwright() as p:
        launch = {'headless': True, 'args': ['--no-sandbox', '--disable-dev-shm-usage']}
        if browser_path:
            launch['executable_path'] = browser_path
        browser = p.chromium.launch(**launch)
        desktop = browser.new_page(viewport={'width': 1440, 'height': 1024}, device_scale_factor=1, accept_downloads=True)
        errors = []
        desktop.on('pageerror', lambda e: errors.append(str(e)))
        desktop.goto(origin, wait_until='domcontentloaded')
        ready_gallery(desktop)
        # Download the shape pack through a normal gallery search, then let its results settle.
        results['first_search_ms'] = round(query(desktop, 'tree'), 1)
        desktop.wait_for_timeout(1100)
        results['hidden_free_cards'] = desktop.locator('#fxGrid .fxcard').count()
        results['hidden_free_descendants'] = desktop.locator('#fxGrid *').count()
        observe_churn(desktop)
        results['warm_enter_ms'] = round(query(desktop, 'rose', enter=True), 1)
        desktop.wait_for_timeout(80)
        results['search_churn'] = churn(desktop)
        # Narrow a broad search and compare overlapping actual card identities.
        query(desktop, 'cross', enter=True)
        desktop.wait_for_timeout(150)
        desktop.evaluate("""() => {
          const key=card=>card.querySelector('.shopen')?.dataset.scid || card.querySelector('.shopen')?.dataset.shfx;
          window._priorCards=new Map([...document.querySelectorAll('.shcard')].map(c=>[key(c),c]));
        }""")
        query(desktop, 'cross with', enter=True)
        results['card_reuse'] = desktop.evaluate("""() => {
          let overlap=0,reused=0;
          for(const card of document.querySelectorAll('.shcard')){
            const id=card.querySelector('.shopen')?.dataset.scid || card.querySelector('.shopen')?.dataset.shfx;
            if(window._priorCards.has(id)){overlap++; if(window._priorCards.get(id)===card)reused++;}
          }
          return {overlap,reused};
        }""")
        if not args.baseline:
            desktop.locator('#shQ').press('Escape')
            assert desktop.locator('#shQ').input_value() == ''
            assert desktop.evaluate("document.activeElement===document.querySelector('#shQ')")
        # A fast category click must win over a pending search debounce.
        desktop.evaluate("""() => {
          const q=document.querySelector('#shQ'); q.value='heart';
          q.dispatchEvent(new InputEvent('input',{bubbles:true,data:'heart'}));
          document.querySelector('[data-shcat="g:boxes"]').click();
        }""")
        desktop.wait_for_timeout(850)
        results['category_wins'] = desktop.locator('[data-shcat="g:boxes"]').get_attribute('aria-pressed') == 'true' and desktop.locator('#shQ').input_value() == ''
        pick_category(desktop, 'featured')
        observe_churn(desktop)
        first_fav = desktop.locator('[data-shfav]').first
        first_fav.focus()
        first_fav.press('Enter')
        desktop.wait_for_timeout(150)
        results['favorite_churn'] = churn(desktop)
        results['favorite_count'] = desktop.locator('[data-shcat=fav] em').inner_text()
        # The modal and dashboard must reflect the same favourite state.
        fav_id = first_fav.get_attribute('data-shfav')
        desktop.locator('#quick [data-mine=fav]').click()
        desktop.wait_for_selector(f'#galDlg[open] [data-fav="{fav_id}"]')
        desktop.locator(f'#galDlg [data-fav="{fav_id}"]').click()
        desktop.wait_for_timeout(120)
        results['favorite_synced'] = desktop.locator(f'[data-shfav="{fav_id}"]').get_attribute('aria-pressed')=='false' and desktop.locator('[data-shcat=fav] em').inner_text()=='0'
        desktop.locator('#galClose').click()
        desktop.wait_for_timeout(200)
        # Keyboard pagination should move focus to the current results count.
        pick_category(desktop, 'all')
        desktop.locator('[data-shpage="2"]').first.press('Enter')
        results['pagination_focus'] = desktop.evaluate("document.activeElement?.id==='shCount'")
        assert '25' in desktop.locator('.shcount').inner_text()
        # The free dialog still needs to populate when explicitly opened.
        desktop.locator('#quick [data-free]').click()
        desktop.wait_for_selector('#freeDlg[open] #fxGrid .fxcard')
        results['opened_free_cards'] = desktop.locator('#fxGrid .fxcard').count()
        desktop.locator('#freeClose').click()
        desktop.wait_for_timeout(150)
        # Modal gallery selection should lead to the actual editor and allow SVG export.
        desktop.locator('#quick [data-group=all]').click()
        desktop.wait_for_selector('#galDlg[open]')
        desktop.wait_for_timeout(300)
        results['all_designs_resets'] = desktop.locator('#galDlg[open] .gtile').count() > 0
        if args.baseline and not results['all_designs_resets']:
            desktop.locator('#galTabs .gtab:not(.mine):not(.all)').first.click()
        desktop.wait_for_selector('#galDlg[open] .gtile')
        tile = desktop.locator('#galDlg .gtile').first
        results['modal_design'] = tile.get_attribute('data-id')
        tile.click()
        wait_preview(desktop)
        rect = desktop.evaluate("""() => ({top:Math.round(document.querySelector('#workspace').getBoundingClientRect().top), nav:Math.round(document.querySelector('.dashboard-nav').getBoundingClientRect().bottom), focused:document.activeElement?.id || ''})""")
        results['modal_editor'] = rect
        results['modal_editor_visible'] = 0 <= rect['top'] <= rect['nav'] + 80
        results['modal_focus'] = rect['focused'] == 'workspace'
        results['recent_count'] = desktop.locator('[data-shcat=recent] em').inner_text()
        with TemporaryDirectory() as tmp:
            with desktop.expect_download(timeout=60000) as pending:
                desktop.locator('#download').click()
            download = pending.value
            dest = Path(tmp) / 'design.svg'
            download.save_as(dest)
            svg = dest.read_bytes()
            root = ET.fromstring(svg)
            assert root.tag.endswith('svg') and root.get('width') and root.get('height')
            results['export'] = {'name': download.suggested_filename, 'width': root.get('width'), 'height': root.get('height'), 'sha256': hashlib.sha256(svg).hexdigest(), 'bytes': len(svg)}
            if desktop.locator('#downloadBundle').count():
                assert desktop.locator('#downloadBundle').is_visible()
                with desktop.expect_download(timeout=60000) as zipped:
                    desktop.locator('#downloadBundle').click()
                zpath=Path(tmp)/'project.zip'; zipped.value.save_as(zpath)
                with zipfile.ZipFile(zpath) as z:
                    assert z.testzip() is None
                    names=z.namelist()
                    assert 'manifest.json' in names and 'cut-notes.txt' in names
                    svgs=[n for n in names if n.endswith('.svg')]
                    assert len(svgs)==1 and z.read(svgs[0])==svg, 'ZIP sheet must match ordinary SVG'
                    manifest=json.loads(z.read('manifest.json'))
                    assert manifest['units']=='mm' and not manifest['containsMachineSettings']
                    assert not any(n.lower().endswith(('.gcode','.nc','.lbrn2')) for n in names)
                    results['zip_export']={'valid':True,'svg_matches':True,'files':len(names)}
        if not args.baseline:
            assert desktop.evaluate("history.state?.lsm==='design'")
            desktop.evaluate("history.back()")
            desktop.wait_for_function("Math.abs(document.querySelector('#showcase').getBoundingClientRect().top-document.querySelector('.dashboard-nav').getBoundingClientRect().bottom)<100", timeout=5000)
            results['back_to_gallery'] = not desktop.locator('#galDlg').is_visible() and desktop.evaluate("document.activeElement?.id==='showcase'")
        # Workshop view is the same live editor; preserve its result across switches.
        desktop.locator('[data-dashboard-mode=workshop]').click()
        desktop.wait_for_function("document.documentElement.dataset.dashboardMode==='workshop'")
        assert not desktop.locator('#download').is_disabled()
        desktop.locator('[data-dashboard-mode=gallery]').click()
        desktop.wait_for_function("document.documentElement.dataset.dashboardMode==='gallery'")
        results['desktop_width'] = check_width(desktop, 1440)
        results['unique_dom_ids'] = desktop.evaluate("(()=>{const x=[...document.querySelectorAll('[id]')].map(n=>n.id);return new Set(x).size===x.length;})()")
        results['desktop_errors'] = errors
        desktop.close()

        mobile = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True,
                                  device_scale_factor=1)
        errors_mobile = []
        mobile.on('pageerror', lambda e: errors_mobile.append(str(e)))
        mobile.goto(origin, wait_until='domcontentloaded')
        ready_gallery(mobile)
        mobile.locator('[data-dash-link=designs]').click()
        # Wait for native fragment navigation to finish before beginning a new,
        # separate editing gesture, just as a person taps the visible search box.
        mobile.wait_for_function("location.hash==='#showcase' && Math.abs(document.querySelector('#showcase').getBoundingClientRect().top-document.querySelector('.dashboard-nav').getBoundingClientRect().bottom)<100", timeout=5000)
        mobile.locator('#shQ').focus()
        assert mobile.evaluate("document.activeElement===document.querySelector('#shQ')")
        # Test composition: the gallery should not tear down the input mid-IME.
        mobile.evaluate("""() => {
          const q=document.querySelector('#shQ'); q.focus(); window._imeOriginal=q;
          q.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
          q.value='wedding'; q.dispatchEvent(new InputEvent('input',{bubbles:true,data:'wedding',isComposing:true}));
        }""")
        mobile.wait_for_timeout(650)
        results['ime_preserved'] = mobile.evaluate("""() => document.querySelector('#shQ')===window._imeOriginal && ![...document.querySelectorAll('.fsum b')].some(el=>el.textContent==='wedding')""")
        mobile.evaluate("document.querySelector('#shQ').dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'wedding'}))")
        mobile.wait_for_function("document.querySelector('.fsum b')?.textContent==='wedding'",timeout=8000)
        results['mobile_search_focused'] = mobile.evaluate("document.activeElement===document.querySelector('#shQ')")
        mobile.locator('.langsw [data-lang=ar]').click()
        mobile.wait_for_function("document.documentElement.dir==='rtl'")
        results['mobile_rtl_width'] = check_width(mobile,390)
        # Search actual Arabic text from the translated categories and open a localized result.
        mobile.locator('#shQ').fill('صليب')
        mobile.wait_for_timeout(850)
        results['arabic_matches'] = mobile.locator('.shcard').count()
        if not args.baseline:
            assert results['arabic_matches'] > 0
        mobile.locator('[data-shcat=featured]').click()
        mobile.locator('.shopen[data-scid]').first.click()
        wait_preview(mobile)
        results['mobile_preview_focused'] = mobile.evaluate("document.activeElement?.id==='workspacePreview'")
        results['mobile_width'] = check_width(mobile,390)
        results['mobile_errors'] = errors_mobile
        mobile.close()

        small = browser.new_page(viewport={'width': 320, 'height': 700}, is_mobile=True, has_touch=True, device_scale_factor=1)
        small.goto(origin, wait_until='domcontentloaded')
        ready_gallery(small); wait_preview(small)
        results['small_width'] = check_width(small,320)
        small.locator('[data-dash-link=preview]').click(); small.locator('#moreDl summary').click()
        results['small_menu_width'] = check_width(small,320)
        small.close()
        browser.close()
    print(json.dumps(results, ensure_ascii=False, indent=2))
    if not args.baseline:
        assert results['hidden_free_cards'] == 0
        assert results['search_churn']['sameSearch'] and results['search_churn']['searchFocused']
        assert results['category_wins']
        assert results['card_reuse']['overlap'] > 0 and results['card_reuse']['reused'] == results['card_reuse']['overlap']
        assert results['favorite_synced'] and results['pagination_focus'] and results['all_designs_resets'] and results['back_to_gallery'] and results['unique_dom_ids']
        assert results['favorite_churn']['sameCard'] and results['favorite_churn']['sameFavorite'] and results['favorite_churn']['favoriteFocused']
        assert int(results['favorite_count']) >= 1
        assert results['opened_free_cards'] > 0
        assert results['modal_editor_visible'] and results['modal_focus']
        assert int(results['recent_count']) >= 1
        assert results['ime_preserved'] and results['mobile_search_focused'] and results['mobile_preview_focused']
        assert not results['desktop_errors'] and not results['mobile_errors']
finally:
    server.terminate()
    server.wait(timeout=10)
