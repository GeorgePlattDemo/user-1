"""Verify the System entry against the real User-1 UI; no supplier requests."""
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright

system = "https://system-candidate-production.up.railway.app/"
server = ThreadingHTTPServer(("127.0.0.1", 0), SimpleHTTPRequestHandler)
Thread(target=server.serve_forever, daemon=True).start()
origin = "http://127.0.0.1:" + str(server.server_port)
entry = origin + "/index.html?from=system#returning"

try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        for width, height in [(390, 820), (1280, 800), (1366, 850)]:
            page = browser.new_page(viewport=dict(width=width, height=height))
            page.set_default_timeout(10000)
            # Verify navigation, not the availability of a separately deployed System.
            page.route(system + "**", lambda route: route.fulfill(
                content_type="text/html", body="<!doctype html><title>System destination</title>"))
            page.goto(entry)
            page.wait_for_selector(".work")
            assert page.url == entry
            assert page.evaluate("performance.getEntriesByType('navigation')[0].redirectCount") == 0
            assert page.locator("#landing").is_hidden()
            assert page.locator(".grid-cell").count() == 35
            assert not page.evaluate("localStorage.getItem('stb.home1.v1')")
            assert page.locator(".archive-link").count() > 0
            demo = page.evaluate("localStorage.getItem('stb.sample.home1')")
            assert page.locator(".proof-layer-inline-link").get_attribute("href") == system + "live/system-build-current.html?from=home#projects"
            for route in page.locator(".route-link").all():
                route.click()
                count = int(route.locator(".ch-count").inner_text().replace("—", "0"))
                assert count == page.locator("#queue button").count()
                for item in page.locator("#queue button").all():
                    note = json.loads(demo)["activity"][int(item.get_attribute("data-event"))]
                    item.click()
                    assert note["note"] in page.inner_text(".selected-note")
                    page.click("#dismiss")
            page.click("#sample .action")
            assert page.locator(".overview").evaluate(
                "async e => {await e.decode(); return [e.naturalWidth,e.naturalHeight]}") == [1448, 1086]
            assert page.locator(".tour-controls select option").count() == 30
            # Scan-to-Build Review 934ea6e, intake only. Owner choices are private by default.
            for selector, count in {
                ".segment": 6, ".legend .li": 3, ".progress .bar i": 3,
                ".field": 16, ".portal": 3, ".mcard": 3, ".packet-core": 1, ".chute": 3,
                ".tier": 3, ".perm.on": 0, ".finding": 4, ".proj .cell": 18, ".pick": 7,
                ".pick option": 27, ".proj .simlink": 4, ".ps li": 10, ".firewalls li": 4,
            }.items():
                assert page.locator("#intake-overlay " + selector).count() == count, selector
            for description in page.locator(".portal .pwhat").all():
                assert description.inner_text().strip()
            for source in page.locator(".sources a").all():
                assert "example=1&from=system" in source.get_attribute("href")
            page.click(".ribbon [data-open=table]")
            page.wait_for_selector(".work")
            assert "from=system" in page.url
            assert page.locator("#sample .close-home").get_attribute("href") == system
            assert page.evaluate("localStorage.getItem('stb.sample.home1')") == demo
            page.click("#sample .close-home")
            page.wait_for_url(system)
            # Save one fictional fact explicitly in the separate owner workspace.
            page.goto(origin + "/index.html#document")
            page.select_option("#destination", label="Room dimensions")
            page.select_option("#source", label="Builder plan")
            for key, value in dict(documentType="Plan", value="121", units="in",
                                   location="Hall", date="2026-04-09", ref="Sheet 2").items():
                page.fill("#" + key, value)
            page.click("#saveFact")
            saved = page.evaluate("localStorage.getItem('stb.home1.v1')")
            assert json.loads(saved)["facts"][0]["value"] == "121 in"
            page.goto(entry)
            page.wait_for_selector(".work")
            assert page.url == entry
            assert page.evaluate("performance.getEntriesByType('navigation')[0].redirectCount") == 0
            assert page.locator("#landing").is_hidden()
            assert "example=1" not in page.url
            assert page.evaluate("localStorage.getItem('stb.home1.v1')") == saved
            assert page.evaluate("localStorage.getItem('stb.sample.home1')") == demo
            for route in page.locator(".route-link").all():
                route.click()
                assert "No recorded packages" in page.inner_text("#queue")
            assert page.evaluate("localStorage.getItem('stb.home1.v1')") == saved
            page.click(".matrix-caption a")
            page.wait_for_url(system + "live/system-build-current.html?from=home&restore-saved=1#projects")
            page.close()
            print("Integrated Returning User PASS", width, height)
        browser.close()
finally:
    server.shutdown()
    server.server_close()
