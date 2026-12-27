"""Real browser: a failed/malformed gallery manifest must not strand the filters.
Run: CHROMIUM_PATH=/tmp/chromium python test/gallery-facts-browser.py
"""
import json
import os
import socket
import subprocess
import time
import urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

repo = Path(__file__).resolve().parent.parent
meta = json.loads((repo / "public/gallery/meta.json").read_text())
with socket.socket() as sock:
    sock.bind(("127.0.0.1", 0))
    port = sock.getsockname()[1]
origin = f"http://127.0.0.1:{port}/"
server = subprocess.Popen(["node", "serve.mjs"], cwd=repo,
                          env={**os.environ, "PORT": str(port)}, stdout=subprocess.DEVNULL)
try:
    for _ in range(100):
        try:
            urllib.request.urlopen(origin, timeout=1).close()
            break
        except OSError:
            time.sleep(.05)
    else:
        raise RuntimeError("server not ready")
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
        page = browser.new_page(viewport={"width": 390, "height": 844})
        calls = []
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        def manifest(route):
            calls.append(route.request.url)
            if len(calls) == 1:
                route.fulfill(status=503, body="temporary error")
            elif len(calls) == 2:
                route.fulfill(status=200, content_type="application/json", body='{"invalid":[1,2,1,1,"c",2,"oops"]}')
            else:
                route.continue_()
        page.route("**/gallery/meta.json?*", manifest)
        page.goto(origin, wait_until="domcontentloaded")
        page.locator("[data-sh-meta-retry]").wait_for()
        assert page.locator("#shGrid .shcard").count() > 0
        assert page.locator("[data-shf='cut']").is_disabled()
        assert not page.locator("#shSort option[value='az']").is_disabled()
        page.locator("#shQ").fill("cross")
        page.locator("#shQ").press("Enter")
        page.wait_for_function("document.querySelector('#shSummary .fsum b')?.textContent === 'cross'")
        assert page.locator("#shGrid .shcard").count() > 0 and len(calls) == 1
        page.locator("[data-sh-meta-retry]").click()
        page.wait_for_function("!!document.querySelector('[data-sh-meta-retry]')")
        assert len(calls) == 2 and page.locator("[data-shf='cut']").is_disabled()
        page.set_viewport_size({"width": 1440, "height": 900})
        page.locator("#quick [data-group=all]").click()
        page.locator("[data-gal-meta-retry]").wait_for()
        assert page.locator("#galBody .gtile").count() > 0
        assert page.locator("[data-gf='cut']").is_disabled()
        page.locator("[data-gal-meta-retry]").click()
        page.wait_for_function("!document.querySelector('[data-gf=cut]').disabled")
        assert len(calls) == 3
        page.locator("#galClose").click()
        page.locator("[data-shcat='all']").click()
        page.locator("[data-shf='cut']").click()
        ids = page.locator("#shGrid [data-scid].shopen").evaluate_all("els=>els.map(e=>e.dataset.scid)")
        assert ids and all(meta[i][4] == "c" for i in ids), ids
        page.locator("[data-shf='eng']").click()
        ids = page.locator("#shGrid [data-scid].shopen").evaluate_all("els=>els.map(e=>e.dataset.scid)")
        assert ids and all("e" in meta[i][4] or "p" in meta[i][4] for i in ids), ids
        for filt, predicate in [
            ("sheet1", lambda m:m[3]==1), ("sheetmany", lambda m:m[3]>1),
            ("engonly", lambda m:("e" in m[4] or "p" in m[4]) and "c" not in m[4] and "s" not in m[4]),
            ("score", lambda m:"s" in m[4]),
        ]:
            page.locator(f"[data-shf='{filt}']").click()
            ids=page.locator("#shGrid [data-scid].shopen").evaluate_all("els=>els.map(e=>e.dataset.scid)")
            assert ids and all(predicate(meta[i]) for i in ids), (filt, ids)
        page.locator("[data-shf='score']").click()
        page.locator("[data-shf='eng']").click()
        assert page.locator("#shMetaStatus").is_hidden()
        # Original prep guidance expands natively, including at a narrow width.
        page.set_viewport_size({"width": 320, "height": 844})
        page.locator("#shQ").fill("Arabic Eid gift savings box")
        page.locator("#shQ").press("Enter")
        prep = page.locator('[data-sh-card="wa5-eid-gift-bank"] .shprep')
        prep.locator("summary").click()
        assert prep.locator("p").is_visible() and "test finger joints" in prep.locator("p").inner_text()
        assert page.evaluate("document.documentElement.scrollWidth") <= 320
        assert not errors, errors
        print("PASS HTTP failure, invalid response, retry, mobile browsing, dialog recovery, precise cut/engraving/scoring and preset-sheet filters")
        browser.close()
finally:
    server.terminate()
    server.wait(timeout=10)
