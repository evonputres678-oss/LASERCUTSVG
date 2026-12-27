"""Real touch regression, narrow workshop and ZIP downloads (local Chrome only)."""
import json, os, socket, subprocess, time, urllib.request, zipfile
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
repo=Path(__file__).resolve().parent.parent
with socket.socket() as s:
    s.bind(('127.0.0.1',0)); port=s.getsockname()[1]
origin=f'http://127.0.0.1:{port}/'
server=subprocess.Popen(['node','serve.mjs'], cwd=repo, env={**os.environ,'PORT':str(port)},stdout=subprocess.DEVNULL)

def wait_preview(page):
    page.wait_for_function("!document.querySelector('#downloadBundle').disabled && document.querySelector('#preview > svg') && !document.querySelector('#downloadBundle').hidden", timeout=60000)
    page.wait_for_timeout(1500)
    page.wait_for_function("!document.querySelector('#downloadBundle').disabled && document.querySelector('#preview > svg')",timeout=60000)

def width(page):
    measured=page.evaluate('document.documentElement.scrollWidth')
    assert measured<=page.viewport_size['width']+1,(page.viewport_size,measured)
    return measured

def zipdownload(page):
    with TemporaryDirectory() as t:
        with page.expect_download(timeout=60000) as download:
            page.locator('#downloadBundle').tap()
        path=Path(t)/'file.zip'; download.value.save_as(path)
        # The ZIP completion message must exist in a polite, atomic status
        # region rather than being available only to sighted users.
        expected='Project ZIP downloaded.'
        if page.evaluate("document.documentElement.lang")=='ar':
            expected=json.loads((repo/'public/i18n/ar_studio.json').read_text())[expected]
        page.wait_for_function("(msg)=>document.querySelector('#toast.show')?.textContent===msg",arg=expected)
        status=page.locator('#toast')
        assert status.get_attribute('role')=='status'
        assert status.get_attribute('aria-live')=='polite'
        assert status.get_attribute('aria-atomic')=='true'
        with zipfile.ZipFile(path) as z:
            assert z.testzip() is None
            names=z.namelist(); manifest=json.loads(z.read('manifest.json'))
            assert manifest['units']=='mm' and not manifest['containsMachineSettings']
            assert 'cut-notes.txt' in names and any(n.endswith('.svg') for n in names)
            return {'filename':download.value.suggested_filename,'members':names}
try:
    for _ in range(100):
        try:
            with urllib.request.urlopen(origin,timeout=1):break
        except OSError:time.sleep(.05)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
        for pixels,lang in [(390,'en'),(320,'ar')]:
            page=browser.new_page(viewport={'width':pixels,'height':800},is_mobile=True,has_touch=True,device_scale_factor=1,accept_downloads=True)
            errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(origin,wait_until='domcontentloaded')
            page.wait_for_selector('.shcard img',timeout=30000)
            if lang=='ar':
                page.locator('.langsw [data-lang=ar]').tap()
                page.wait_for_function("document.documentElement.dir==='rtl'")
            page.locator('[data-dash-link=designs]').tap()
            page.wait_for_function("location.hash==='#showcase' && Math.abs(document.querySelector('#showcase').getBoundingClientRect().top-document.querySelector('.dashboard-nav').getBoundingClientRect().bottom)<100")
            page.locator('#shQ').tap()
            page.keyboard.type('cable' if lang=='en' else 'كابل')
            page.wait_for_timeout(700)
            print('search',pixels,lang,page.locator('#shQ').input_value(),page.evaluate('document.activeElement?.id'),page.locator('.shcard').count(),flush=True)
            assert page.evaluate("document.activeElement===document.querySelector('#shQ')")
            page.locator('#shQ').press('Escape')
            page.locator('[data-shcat=featured]').tap()
            page.locator('.shopen[data-scid]').first.tap()
            wait_preview(page)
            assert page.evaluate("document.activeElement?.id==='workspacePreview'")
            print('design',pixels,width(page),zipdownload(page),flush=True)
            page.locator('#moreDl summary').tap(); assert page.locator('#moreDl').get_attribute('open') is not None
            width(page); page.locator('#moreDl summary').tap()
            page.locator('[data-dashboard-mode=workshop]').tap()
            page.wait_for_function("document.documentElement.dataset.dashboardMode==='workshop'")
            page.locator('[data-src=project]').tap(); page.locator('#project').select_option('workshop')
            page.locator('#wkKind').select_option('cablekit')
            assert page.locator('#wkCount').get_attribute('min')=='3'
            assert page.locator('#wkSize').get_attribute('max')=='12'
            page.locator('#wkShape').select_option('cabledesk')
            page.locator('#wkList').tap(); page.locator('#wkList').fill('Camera, Audio, USB')
            page.locator('#wkCount').fill('3')
            page.locator('#wkSize').fill('7')
            page.locator('#wkSize').press('Tab')
            wait_preview(page)
            print('workshop',pixels,width(page),page.locator('#wkSizeLab').inner_text(),zipdownload(page),flush=True)
            page.locator('#wkKind').select_option('drawerdivider')
            assert page.locator('#wkSize').get_attribute('step')=='0.1'
            for selector,value in [('#wkSize','260.5'),('#wkDrawerDepth','225.4'),('#wkDrawerHeight','42.5'),('#wkCount','4'),('#wkDrawerRows','3')]:
                assert page.locator(selector).is_visible()
                page.locator(selector).fill(value)
            page.locator('#wkShape').select_option('dividerwidefront')
            page.locator('#wkDrawerHeight').press('Tab')
            wait_preview(page)
            assert page.locator('#wkDrawerDepth').input_value()=='225.4'
            print('drawer divider',pixels,lang,width(page),zipdownload(page),flush=True)
            page.locator('#wkKind').select_option('handloom')
            assert page.locator('#wkSize').get_attribute('min')=='120'
            assert page.locator('#wkCount').get_attribute('max')=='32'
            assert not page.locator('#wkDrawerDepth').is_visible()
            page.locator('#wkShape').select_option('loomportrait')
            page.locator('#wkSize').fill('170')
            page.locator('#wkCount').fill('16')
            page.locator('#wkCount').press('Tab')
            wait_preview(page)
            print('weaving frame',pixels,lang,width(page),zipdownload(page),flush=True)
            # Keyboard tab semantics, on the same mobile layout and locale.
            selected=page.locator('#sourceTab-project')
            assert selected.get_attribute('aria-selected')=='true'
            assert page.locator('#sourcePane-project').get_attribute('role')=='tabpanel'
            assert page.locator('#sourcePane-project').get_attribute('aria-labelledby')=='sourceTab-project'
            assert selected.get_attribute('aria-controls')=='sourcePane-project'
            selected.focus()
            page.keyboard.press('ArrowLeft' if lang=='en' else 'ArrowRight')
            assert page.evaluate("document.activeElement.id==='sourceTab-idea'")
            assert selected.get_attribute('aria-selected')=='true'
            assert page.locator('#sourcePane-project').is_visible()
            page.keyboard.press('Home')
            assert page.evaluate("document.activeElement.id==='sourceTab-image'")
            page.keyboard.press('End')
            assert page.evaluate("document.activeElement.id==='sourceTab-project'")
            page.keyboard.press('Home')
            page.keyboard.press('Enter')
            assert page.locator('#sourceTab-image').get_attribute('aria-selected')=='true'
            assert page.locator('#sourcePane-image').is_visible()
            assert not page.locator('#sourcePane-project').is_visible()
            page.keyboard.press('End')
            page.keyboard.press('Space')
            assert selected.get_attribute('aria-selected')=='true'
            assert page.locator('#sourcePane-project').is_visible()
            assert page.locator('[role=tab][tabindex="0"]').count()==1
            page.keyboard.press('Home')
            page.keyboard.press('Tab')
            assert selected.get_attribute('tabindex')=='0'
            assert not page.evaluate("document.activeElement.closest('[role=tablist]')")
            print('keyboard tabs',pixels,lang,'passed',flush=True)
            assert not errors,errors
            page.close()
        browser.close()
finally:
    server.terminate(); server.wait(timeout=10)
