import os
import pathlib
import subprocess
import sys

from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parents[1]
os.chdir(root)
proc = subprocess.Popen(
    [sys.executable, "server.py"],
    env=dict(os.environ, TB_DB=":memory:", TB_PORT="8811"),
    stdout=subprocess.PIPE,
)
try:
    assert proc.stdout.readline()
    with sync_playwright() as w:
        b = w.chromium.launch(
            executable_path=os.getenv("TB_BROWSER"),
            args=["--no-sandbox", "--disable-gpu"],
        )
        p = b.new_page(viewport={"width": 390, "height": 844})
        p.set_default_timeout(2000)
        errors = []
        p.on("pageerror", lambda e: (print(e), errors.append(str(e))))
        p.on(
            "dialog", lambda d: (print(d.message), errors.append(d.message), d.accept())
        )
        E = p.evaluate
        p.goto((root / "Orbit.html").as_uri())
        p.click('[onclick="seeDemo()"]')
        p.click("#explore")
        p.keyboard.press("ArrowUp")
        p.click("#confirmWalk")
        p.goto("http://127.0.0.1:8811")
        p.click('[onclick="hub.toggleLanguage()"]')

        def enter(n, action="join"):
            p.fill("[name=n]", n)
            p.fill("[name=p]", "testpassword")
            p.click("[value=" + action + "]")
            p.wait_for_selector("#orbit")

        enter("Lumi")
        p.click("#care")
        p.click("#work")
        p.wait_for_selector("#work:disabled")
        E("showHome()")
        p.click("#design")
        p.locator("#loom").click(position={"x": 40, "y": 15})
        p.click("#listPattern")
        p.wait_for_selector("#booths button")
        E("leave()")
        enter("Pico")
        p.click("#design")
        p.click("#booths button")
        p.wait_for_selector("#booths button:has-text('Hang in room')")
        p.click("#booths button")
        p.wait_for_selector("#orbit")
        assert E("me.companion.stars===4&&me.companion.badge===1")
        p.click("#explore")
        p.keyboard.press("ArrowRight")
        p.click("#confirmWalk")
        p.wait_for_selector("#confirmWalk:disabled")
        assert E("me.companion.position[0]===21")
        assert E("document.body.scrollWidth") == 390
        p.keyboard.press("ArrowLeft")
        p.click("#confirmWalk")
        p.wait_for_selector("#confirmWalk:disabled")
        assert E("me.companion.position[0]===20")
        if os.getenv("PREVIEW"):
            p.screenshot(path=os.getenv("PREVIEW"))
        E("leave()")
        enter("Lumi", "login")
        assert E("me.companion.stars") == 9
        E("family();promote()")
        E("shelf(false)")
        assert E("archiveRev") == 1
        E("showHome();studio();journal();town();library6();walk();showHome()")
        p.click('[onclick="accountSettings()"]')
        p.fill('[name=current]', 'testpassword')
        p.fill('[name=replacement]', 'changed-password-18')
        p.fill('[name=repeat]', 'changed-password-18')
        p.click('#credentials button.on')
        p.wait_for_selector('[name=n]')
        assert E('me === null && !token')
        assert not errors, errors
        print("PASS browser, two accounts, work, map, trade, room, family")
finally:
    proc.terminate()
    proc.wait()
