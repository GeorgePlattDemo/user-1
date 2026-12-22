"""Run from the User-1 root using Playwright and a local browser."""
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright

server = ThreadingHTTPServer(("127.0.0.1", 0), SimpleHTTPRequestHandler)
Thread(target=server.serve_forever, daemon=True).start()
origin = f"http://127.0.0.1:{server.server_port}"
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    results = []
    for assisted, width in [(False, 390), (True, 1200)]:
        page = browser.new_page(viewport={"width": width, "height": 840})
        page.set_default_timeout(4000)
        errors = []
        page.on("request", lambda req: None if req.url.startswith(origin + "/") else errors.append(req.url))
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.goto(origin + "/04-home/example.html")
        page.locator('[data-open="table"]').first.click()
        page.click('[data-toggle="1"]')
        if assisted:
            page.click("#helper")
        original = page.evaluate("localStorage.getItem('stb.sample.home1')")
        page.click('[data-project="1"][data-stage="1"]')
        page.wait_for_selector("[data-glass]")
        assert page.locator("#window-pilot aside").count() == int(assisted)
        assert page.locator(".wp-list input").count() == 14
        assert page.locator(".wp-list input:checked").count() == 3
        page.click(".wp-list summary")
        page.uncheck('[value="W-014"]')
        assert not page.locator(".wp-budget").count()
        page.click("[data-clear]")
        assert not page.locator(".wp-list input:checked").count()
        page.click("[data-reset]")
        page.click(".wp-list summary")
        assert "$2,310.00" in page.inner_text(".wp-status")
        page.click("[data-glass]")
        assert "$2,215.00" in page.inner_text(".wp-status")
        page.click("[data-visit]")
        assert "W-014 failed" in page.inner_text(".wp-hold")
        assert not page.locator(".wp-budget:visible").count()
        page.click("[data-revise]")
        page.click("#dismiss")
        page.click('[data-project="1"][data-stage="2"]')
        page.wait_for_selector(".wp-budget")
        assert "$1,490.00" in page.inner_text(".wp-budget:visible")
        assert "W-014 stays unresolved" in page.inner_text(".wp-hold")
        assert page.evaluate("document.querySelector('#cell').scrollWidth <= document.querySelector('#cell').clientWidth")
        results.append(page.inner_text(".wp-status"))
        assert page.evaluate("localStorage.getItem('stb.sample.home1')") == original
        assert not errors, errors
        page.close()
    assert results[0] == results[1]
    browser.close()
server.shutdown()
print("PASS • offline Windows pilot, helper parity, scoped answers and isolation")
