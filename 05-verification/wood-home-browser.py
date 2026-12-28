"""Exercise the paired source trees in a real browser on distinct HTTPS origins.
Routes checked-out static assets. APIs fail closed unless a local pinned System API is supplied.
Run: SYSTEM_ROOT=/path/to/new-system python3 05-verification/wood-home-browser.py
"""
import json, mimetypes, os
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from playwright.sync_api import sync_playwright

system = "https://system-candidate-production.up.railway.app"
home = "https://user-1-production-9485a3c4.up.railway.app"
roots = {system: Path(os.environ["SYSTEM_ROOT"]) / "public", home: Path(__file__).resolve().parents[1]}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"), args=["--no-sandbox"])
    context = browser.new_context(viewport={"width":1366,"height":850})
    def static(route):
        url = urlparse(route.request.url)
        origin = url.scheme + "://" + url.netloc
        root = roots.get(origin)
        api = os.getenv("SYSTEM_API_ORIGIN")
        if origin == system and url.path.startswith("/api/") and api:
            req = Request(api + url.path + ("?" + url.query if url.query else ""),
                          data=route.request.post_data_buffer, method=route.request.method,
                          headers={"Content-Type":route.request.headers.get("content-type","application/json")})
            try:
                res = urlopen(req, timeout=15)
            except HTTPError as error:
                res = error
            return route.fulfill(status=res.status, content_type=res.headers.get("content-type","application/json"), body=res.read())
        if not root or url.path.startswith("/api/"):
            return route.fulfill(status=503, content_type="application/json", body="{}")
        f = root / (url.path.lstrip("/") or ("index.html" if origin == home else "live/system-build-current.html"))
        if not f.is_file():
            return route.fulfill(status=404, body="Not found")
        route.fulfill(path=str(f), content_type=mimetypes.guess_type(f)[0] or "application/octet-stream")
    context.route("**/*", static)
    page = context.new_page()
    page.on("pageerror",lambda error: print("PAGE ERROR",error,flush=True))
    page.goto(system + "/live/system-build-current.html#projects")
    frame=page.frame_locator("#stb-current").frame_locator("iframe").locator("html")
    frame.wait_for()
    f=next(f for f in page.frames if f.locator("#projects .tile[data-go=alcove-capture]").count())
    f.wait_for_function("!!document.documentElement.dataset.canonicalJourneyVersion", timeout=20000)
    f.locator("#projects .tile[data-go=alcove-capture]").click()
    page.locator("#home-build-action button").wait_for(state="visible",timeout=5000)
    f.locator('#alcove-idea button[data-go="alcove-capture"]').first.click()
    f.locator('#alcove-capture button[data-go="alcove-config"]').first.click()
    f.locator("#alcove-config").wait_for()
    if os.getenv("SYSTEM_API_ORIGIN"):
        f.wait_for_function("STBAlcoveLive.state().answer?.definitionRevisionId === STBAlcoveLive.revision().definitionRevisionId", timeout=20000)
    expected=f.evaluate("STBAlcoveLive.revision()")
    with page.expect_popup() as popup:
        page.locator("#home-build-action button").click()
    target=popup.value
    target.locator("#save-build").wait_for()
    assert target.evaluate("localStorage.getItem('stb.home1.v1')") is None
    target.locator("#build-name").fill("Hall shelf")
    target.locator("#save-build").click()
    target.locator("#cell-title").wait_for()
    saved=json.loads(target.evaluate("localStorage.getItem('stb.home1.v1')"))
    assert saved["projects"][0]["name"] == "Hall shelf"
    assert saved["activity"][0]["woodBuild"]["tile"] == "alcove"
    assert saved["activity"][0]["woodBuild"]["revision"] == expected
    if os.getenv("SYSTEM_API_ORIGIN"):
        assert saved["activity"][0]["woodBuild"]["answer"]["definitionRevisionId"] == expected["definitionRevisionId"]
    else:
        assert saved["activity"][0]["woodBuild"]["answer"] is None
    assert len(saved["activity"]) == 1
    assert not saved["preferences"] and not saved["confirmations"]
    target.reload()
    target.locator(".archive-link").first.click()
    target.locator("#cell").get_by_text("Inspect saved woodworking version",exact=True).first.click()
    assert target.locator("#cell pre").first.is_visible()
    # Cancel an independent handoff before any change.
    with page.expect_popup() as popup:
        page.locator("#home-build-action button").click()
    cancelled=popup.value
    cancelled.locator("#save-build").wait_for()
    cancelled.locator("#cancel-build").click()
    assert json.loads(cancelled.evaluate("localStorage.getItem('stb.home1.v1')")) == saved
    cancelled.close()
    # Change the actual bench definition, then append it without replacing the first version.
    f.locator("#x-w").fill("44")
    f.locator("#x-w").press("Enter")
    f.wait_for_function("(id)=>STBAlcoveLive.revision().definitionRevisionId!==id",arg=expected["definitionRevisionId"])
    changed=f.evaluate("STBAlcoveLive.revision()")
    if os.getenv("SYSTEM_API_ORIGIN"):
        f.wait_for_function("STBAlcoveLive.state().answer?.definitionRevisionId === STBAlcoveLive.revision().definitionRevisionId", timeout=20000)
    with page.expect_popup() as popup:
        page.locator("#home-build-action button").click()
    target2=popup.value
    target2.locator("#save-build").wait_for()
    target2.locator("#build-target").select_option("0")
    target2.locator("#save-build").click()
    target2.wait_for_function("JSON.parse(localStorage.getItem('stb.home1.v1')).activity.length === 2")
    assert json.loads(target2.evaluate("localStorage.getItem('stb.home1.v1')"))["activity"][0] == saved["activity"][0]
    appended=json.loads(target2.evaluate("localStorage.getItem('stb.home1.v1')"))
    assert appended["activity"][1]["woodBuild"]["revision"] == changed
    print("PASS: real library → selected build → review → owner save → archive → changed version append; " +
          ("pinned Store API" if os.getenv("SYSTEM_API_ORIGIN") else "offline Store unavailable"))
    browser.close()
