"""Run with the Store One window server listening on loopback port 8092."""
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright

origin = "http://127.0.0.1:8091"
endpoint = "http://127.0.0.1:8092/v1/home-1/window-budget"
server = ThreadingHTTPServer(("127.0.0.1", 8091), SimpleHTTPRequestHandler)
Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    runs = []
    for assisted, width in [(False, 390), (True, 1200)]:
        page = browser.new_page(viewport={"width": width, "height": 840})
        page.set_default_timeout(5000)
        requests, errors = [], []

        def inspect(req):
            if req.url == endpoint:
                requests.append(req.post_data_json)
                assert not req.headers.get("referer")
            elif not req.url.startswith(origin + "/") or req.url.endswith("window-pilot.json"):
                errors.append(req.url)

        page.on("request", inspect)
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.goto(origin + "/04-home/example.html")
        page.locator('[data-open="table"]').first.click()
        page.click('[data-toggle="1"]')
        if assisted:
            page.click("#helper")
        before = page.evaluate("localStorage.getItem('stb.sample.home1')")
        page.click('[data-project="1"][data-stage="1"]')
        page.wait_for_selector("[data-send]")
        assert not requests and not page.locator(".wp-budget").count()
        assert bool(page.locator("#window-pilot aside").count()) == assisted

        def check(amount):
            page.click("[data-send]")
            page.wait_for_selector(".wp-budget:visible")
            assert amount in page.inner_text(".wp-budget:visible")
            assert page.evaluate("document.querySelector('#cell').scrollWidth <= document.querySelector('#cell').clientWidth")

        check("$2,310.00")
        page.uncheck('[data-upgrade="W-014"]')
        assert not page.locator(".wp-budget").count()
        check("$2,215.00")
        page.click("[data-field]")
        assert not page.locator(".wp-budget:visible").count()
        page.click("[data-pair]")
        check("$1,490.00")
        assert "W-014 failed" in page.inner_text(".wp-status")
        assert "FIELD_MEASURE" not in requests[-1]["services"]
        assert "catalogHash" in requests[-1]
        page.click("#dismiss")
        page.click('[data-project="1"][data-stage="2"]')
        page.wait_for_selector(".wp-budget:visible")
        page.click("[data-reset]")
        page.click(".wp-list summary")
        page.check('.wp-list [value="W-001"]')
        check("$3,055.00")
        assert requests[-1]["qty"] == 4
        # Hold a real Store response while the owner changes the scope.
        waiting = []
        page.route(endpoint, lambda route: waiting.append(route), times=1)
        with page.expect_request(endpoint):
            page.click("[data-send]")
        page.uncheck('.wp-list [value="W-001"]')
        with page.expect_request_finished(predicate=lambda r: r.url == endpoint):
            waiting[0].continue_()
        page.wait_for_function("() => document.querySelector('[data-send]:enabled')")
        assert not page.locator(".wp-budget").count()
        page.route(endpoint, lambda route: route.abort())
        page.click("[data-send]")
        page.get_by_text("Store unavailable", exact=False).wait_for()
        assert not page.locator(".wp-budget").count()
        assert page.evaluate("localStorage.getItem('stb.sample.home1')") == before
        assert not errors, errors
        runs.append(requests)
        page.close()
    assert runs[0] == runs[1]
    browser.close()
server.shutdown()
print("PASS • real local Store, mixed glass, revised pair, fourth opening, outage, Helper parity")
