"""Serve only the assembled public site on loopback."""
import os
import http.server
import threading
from functools import partial
from pathlib import Path
from playwright.sync_api import sync_playwright

site = Path(__file__).resolve().parents[2] / "_site"
handler = partial(http.server.SimpleHTTPRequestHandler, directory=str(site))
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    for engine in ([pw.chromium] if os.getenv("TB_PUBLIC") else [pw.chromium, pw.webkit]):
        browser = engine.launch(executable_path=os.getenv("TB_BROWSER"))
        p = browser.new_page(viewport={"width":390,"height":844},has_touch=True,is_mobile=True)
        p.set_default_timeout(12000)
        errors = []
        p.on("pageerror",lambda e: errors.append(str(e)))
        p.goto(os.getenv("TB_PUBLIC",f"http://127.0.0.1:{server.server_port}/")+"?v=18")
        assert p.locator('script[src="observatory.js?v=18"]').count() == 1
        p.wait_for_function("window.orbitSnapshot?.count===315")
        p.tap(".walk-link")
        p.wait_for_selector("iframe[src='walk/']")
        p.tap('[data-mode="home"]')
        f = p.frame_locator('iframe[data-orbit-panel="village"]')
        f.locator('[name=n]').fill("별하나")
        f.locator("#entry button").tap()
        f.locator("#care").tap()
        f.locator("#work").tap()
        f.locator("#work:disabled").wait_for()
        p.tap('[data-mode="home"]')
        f.locator('[onclick="checkpointMenu()"]').tap()
        f.locator('#pin').tap()
        assert not f.locator('#restore').is_disabled()
        p.tap('[data-mode="letters"]')
        f.locator("#field").wait_for()
        p.tap('[data-mode="map"]')
        f.locator("#arrows button").first.tap()
        f.locator("#confirmWalk").tap()
        f.locator("#confirmWalk:disabled").wait_for()
        p.tap('[data-mode="notes"]')
        f.locator("#entries").wait_for()
        assert f.locator("#entries section").count() == 6
        before = p.evaluate("JSON.parse(localStorage.star6)")
        p.set_viewport_size({"width":844,"height":390})
        p.tap('[data-mode="home"]')
        f.locator('[onclick="checkpointMenu()"]').tap()
        f.locator("#restore").tap()
        f.locator("#confirmRestore").tap()
        f.locator("#orbit").wait_for()
        p.reload()
        p.tap("#village")
        f.locator("#orbit").wait_for()
        after = p.evaluate("JSON.parse(localStorage.star6)")
        assert before["id"] == after["id"] and before["s"] == after["s"]
        assert before["companion"]["position"][0] == after["companion"]["position"][0]+1
        assert not errors, errors
        print("PASS",engine.name,"315 residents, routes, touch, rotation, checkpoint, reload")
        browser.close()
server.shutdown()
