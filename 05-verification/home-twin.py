"""Run with start-cluster.mjs on loopback using disposable data and the pinned Store."""
import json
import os
from playwright.sync_api import sync_playwright

origin = "http://127.0.0.1:8080"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width, height in [(390, 820), (1024, 850), (1280, 800)]:
        page = browser.new_page(viewport=dict(width=width, height=height))
        page.set_default_timeout(4000)
        errors, sends = [], []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" and "409 (Conflict)" not in msg.text else None)

        def request(req):
            if not req.url.startswith(origin + "/"):
                errors.append(req.url)
            if req.url.endswith("/fanout") and req.post_data_json["action"] == "confirm":
                sends.append(req.post_data_json)

        page.on("request", request)
        loc = page.locator
        click = page.click

        def fits():
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

        def export():
            with page.expect_download() as result:
                click("#export")
            return json.loads(result.value.path().read_text())

        page.goto(origin)
        fits()
        assert loc("#workspace").is_hidden() and loc("#resume").is_hidden()
        assert loc("#make").inner_text().startswith("Make something")
        click("#make")
        page.wait_for_selector("#topIn")
        assert loc("#kind").input_value() == "alcove"
        assert loc("#keep").is_hidden()
        page.fill("#topIn", "66")

        def ask(expected):
            with page.expect_response("**/guest/play") as response:
                click("#play button")
            assert response.value.request.post_data_json == expected
            page.wait_for_selector("#keep")
            fits()
            return response.value.json()["answer"]

        pine = ask(dict(kind="alcove", topIn=66, species="pine"))
        assert pine["status"] == "SUPPORTABLE"
        assert loc("#consequence .consequence").inner_text() == f'${pine["budget"]["totalCents"] / 100:.2f}'
        click('[data-action="accept-budget"]')
        with page.expect_download() as package:
            click("#agreement a[download]")
        packet = json.loads(package.value.path().read_text())
        assert packet["decision"]["action"] == "accept-budget"
        assert not page.evaluate("localStorage.getItem('stb.home1.v1')")
        page.select_option("#species", "cherry")
        assert loc("#keep").is_hidden() and not loc("#agreement a").count()
        cherry = ask(dict(kind="alcove", topIn=66, species="cherry"))
        assert cherry["status"] == "REFUSED"
        assert cherry["code"] in loc("#consequence").inner_text()
        assert not loc("#consequence .consequence, [data-action=accept-budget]").count()
        click("#note")
        page.wait_for_selector("#value")
        assert loc("#destination").input_value() == "Alcove geometry"
        assert loc("#status").input_value() == "Estimated"
        assert not loc("#value").input_value()
        assert not page.evaluate("localStorage.getItem('stb.home1.v1')")
        fits()
        blank = export()
        assert not any(blank[k] for k in ("facts", "projects", "preferences"))
        page.goto(origin)
        click("#home")
        click("#start")
        click('[href="#document"]')
        page.select_option("#destination", label="Room dimensions")
        page.select_option("#source", label="Builder plan")
        for key, value in dict(documentType="Plan", value="121", units="in", location="Hall",
                               date="2026-04-09", ref="Sheet 2").items():
            page.fill("#" + key, value)
        click("#saveFact")
        saved = export()
        fact = saved["facts"][0]
        assert fact["value"] == "121 in" and fact["ref"] == "Plan · Sheet 2 · Hall"
        click("#sample a")
        fits()
        for section in loc(".sec-head").all():
            section.press("Enter")
            section.press("Enter")
        for i, btn in enumerate(loc("[data-report]").all(), 1):
            btn.click()
            assert loc("#pct").inner_text().startswith(f"{i} of 3")
            assert loc('[data-type="Windows"]').inner_text().count("Sample recorded") == int(i >= 2)
        assert "0% available" in loc("#pct").inner_text()
        assert "Sample recorded" in loc('[data-type="Critical fit"]').inner_text()
        for btn in loc(".perm").all():
            btn.click()
            assert btn.get_attribute("aria-pressed") == "true"
            btn.click()
            assert btn.get_attribute("aria-pressed") == "false"
        picks = loc(".pick")
        assert picks.count() == 7
        chosen = []
        for field in picks.all():
            for i in range(field.locator("option").count()):
                field.select_option(index=i)
            field.select_option(index=0)
            field.select_option(index=1)
            chosen.append(field.input_value())
        page.reload()
        page.wait_for_selector(".linked")
        assert [f.input_value() for f in picks.all()] == chosen
        loc("[data-open=table]").first.click()
        page.wait_for_selector("table")
        fits()
        for value in chosen:
            assert value in page.inner_text("table")
        projects = export()["projects"]
        for i, values in enumerate([chosen[:2], chosen[2:5], chosen[5:6], chosen[6:]]):
            notes = projects[i]["notes"]
            assert all(v in notes.values() for v in values)
        click("[data-study=start]")
        click("[data-study=amend]")
        assert page.inner_text("table").count("30 in · 2026-04-18") == 2
        assert page.inner_text("table").count("31 in · 2026-05-02") == 2
        assert len([f for f in export()["facts"] if f["key"] == "Finished sill height"]) == 2
        click('table [data-toggle="1"]')
        for stage in range(5):
            cell = loc(f'table [data-stage="{stage}"]')
            cell.press("Enter")
            assert loc("#dismiss").evaluate("b => b===document.activeElement")
            if stage in (1, 2):
                page.wait_for_selector(".wp-list")
            fits()
            page.keyboard.press("Escape")
            assert cell.evaluate("b => b===document.activeElement")
        click('table [data-stage="1"]')
        page.fill("#entry", "Original design")
        click("#append")
        click("#sample a")
        picks.nth(2).select_option(index=2)
        loc("[data-open=table]").first.click()
        assert "Original design" in loc(".archive").inner_text()
        assert "changed from" in loc(".archive").inner_text()
        click('#sample a[href="index.html"]')
        page.reload()
        click("#resume a")
        assert export() == saved
        page.goto(origin)
        click(".alternate")
        page.fill("#lengthIn", "18")
        assert ask(dict(kind="braces", lengthIn=18))["status"] == "SUPPORTABLE"
        click('a[href="../index.html#home"] >> nth=0')
        assert export() == saved
        assert not sends
        click(".specimen summary")
        page.wait_for_selector("#live-yards input")
        confirm = loc("[data-live=confirm]")
        accept = loc("[data-live=accept]")
        assert confirm.is_disabled() and accept.is_disabled()
        assert not loc("#live-yards :checked").count()

        def act(name):
            click("[data-live=" + name + "]")
            page.wait_for_function("!document.querySelector('#live-intake').inert")

        act("helper")
        assert not sends and confirm.is_disabled()
        act("load")
        act("validate")
        act("quote")
        assert "Choose at least" in loc("#live-summary").inner_text()
        click('[value="yard-full"]')
        act("quote")
        assert confirm.is_disabled()
        for suffix in ["missing", "0"]:
            page.fill("#live-packages", "home-1:" + suffix)
            act("quote")
            assert confirm.is_enabled() == (suffix == "0"), loc("#live-summary").inner_text()
        preview = json.loads(loc("#live-output").text_content())["data"]
        output = loc("#boundary").inner_text()
        pkg = preview["wire"]["packages"][0]
        assert preview["disclosedRevisions"][0]["revision"] in output
        assert pkg["revisionId"] in output and pkg["packageId"] in output
        assert loc("#boundary [data-field]").count() == len(pkg["definition"])

        def values(item):
            if isinstance(item, dict):
                for child in item.values():
                    yield from values(child)
            elif isinstance(item, list):
                yield from (str(child) for child in item)
            else:
                yield "Unspecified" if item is None else str(item)

        for key, value in pkg["definition"].items():
            displayed = loc(f'[data-field="{key}"]').inner_text()
            assert all(part in displayed for part in values(value)), displayed
        fits()
        act("cancel")
        assert confirm.is_disabled() and not sends
        act("quote")
        click('[value="yard-cut"]')
        assert confirm.is_disabled()
        act("quote")
        act("confirm")
        result = loc("#live-summary").inner_text()
        assert "SUPPORTABLE" in result and "OPERATION_NOT_REGISTERED" in result, result
        assert len(sends) == 1 and confirm.is_disabled()
        assert accept.is_disabled()
        page.select_option("#live-offers", index=1)
        assert accept.is_enabled()
        click('[value="yard-full"]')
        assert accept.is_disabled()
        act("quote")
        act("confirm")
        assert len(sends[-1]["targetNodeIds"]) == 1
        assert "REFUSED" in loc("#live-summary").inner_text() and accept.is_disabled()
        click('[value="yard-full"]')
        act("quote")
        assert confirm.is_enabled()
        # A second editor changes the saved revision after the preview.
        result = page.evaluate("""async () => (await fetch('/v1/home-1/twin/brace', {
            method:'POST', headers:{'content-type':'application/json'},
            body:JSON.stringify({lengthIn:18, species:'spf', grade:'construction'})
        })).status""")
        assert result == 200
        with page.expect_response("**/fanout") as stale:
            act("confirm")
        assert stale.value.status == 409 and not stale.value.json()["transmitted"]
        assert "REVISION_STALE" in loc("#live-summary").inner_text()
        assert confirm.is_disabled() and accept.is_disabled() and not loc("#boundary").inner_text()
        fits()
        # Return from the wood project and save a design choice manually.
        page.goto(origin)
        click("#make")
        page.fill("#topIn", "66")
        ask(dict(kind="alcove", topIn=66, species="pine"))
        assert "66 in" in loc("#reuse").inner_text()
        click("#note")
        page.fill("#value", "66")
        page.fill("#units", "in")
        page.fill("#ref", "Top shelf proposal")
        click("#saveFact")
        page.goto(origin)
        click("#resume a")
        updated = export()
        assert updated["facts"][:-1] == saved["facts"]
        shelf = updated["facts"][-1]
        assert (shelf["key"], shelf["value"], shelf["status"]) == ("Alcove geometry", "66 in", "Estimated")
        assert shelf["ref"] == "Top shelf proposal"
        # A saved owner goes straight to their own matrix, even with a demo present.
        page.goto(origin)
        click("#returning")
        page.wait_for_selector(".work")
        assert export() == updated
        click("#start")
        page.wait_for_selector("#owner-overview .overview")
        click("#owner-overview [data-next]")
        assert loc(".tour-controls select").input_value() == "1"
        assert not loc("#intake-overlay").count()
        click("#owner-overview [data-record]")
        click("#sample .close-home")
        page.wait_for_selector("#returning")
        # Existing fictional work remains intact when opening Returning User.
        previous = json.loads(page.evaluate("localStorage.getItem('stb.sample.home1')"))
        page.goto(origin)
        click("#demo")
        page.wait_for_selector("table .grid-cell")
        extended = export()
        assert extended["activity"][-len(previous["activity"]):] == previous["activity"]
        assert extended["facts"] == previous["facts"]
        assert extended["preferences"] == previous["preferences"]
        for i, project in enumerate(previous["projects"]):
            assert extended["projects"][i]["notes"] == project["notes"]
        assert "Original design" in loc(".archive").inner_text()

        # First visit to the fictional matrix with a separate saved owner record.
        page.evaluate("localStorage.removeItem('stb.sample.home1')")
        page.goto(origin)
        click("#demo")
        page.wait_for_selector("table .grid-cell")
        assert loc("#workspace > .tag").inner_text().startswith("HOME-1 · FICTIONAL")
        assert loc(".sources").is_hidden()
        assert loc("table .grid-cell").count() == 35
        assert loc(".rownum").all_inner_texts() == list("1234567")
        assert loc("th.fn-h").count() == 5
        assert loc(".cell-live-dot").count() == 7
        assert loc(".stage-done").count() == 6
        assert loc(".work .channel-list li").count() == 6
        assert loc(".work .legend").is_visible()
        assert loc(".vname.anchor").first.inner_text().startswith("Woodwork")
        assert loc(".vname.proof").first.inner_text().startswith("Windows")
        assert loc(".archive-link").count() == 13
        assert loc("#import").is_hidden()
        fits()
        left, right = [item.bounding_box() for item in loc(".work > .projects, .work > .rail").all()]
        if width == 390:
            assert right["y"] >= left["y"] + left["height"]
        else:
            assert right["x"] >= left["x"] + left["width"]
            assert loc(".scroll").evaluate("e => e.clientWidth === e.scrollWidth")
            assert loc("table").bounding_box()["y"] + loc("table").bounding_box()["height"] <= height
        demo = export()
        assert [p["type"] for p in demo["projects"]] == [
            "Critical fit", "Windows", "Deck", "Patio", "Doors", "Siding", "Roofing"]
        assert not demo["preferences"]
        stages = ["Research", "Design", "Quote / Shop", "Purchase", "Fulfillment"]
        for cell in loc("table .grid-cell").all():
            project = demo["projects"][int(cell.get_attribute("data-project"))]
            stage = stages[int(cell.get_attribute("data-stage"))]
            cell.click()
            assert loc("#cell-title").inner_text() == project["name"] + " / " + stage
            click("#dismiss")
        for link in loc(".archive-link").all():
            entry = demo["activity"][int(link.get_attribute("data-event"))]
            assert entry["ref"].startswith("Fictional owner")
            link.press("Enter")
            selected = loc(".selected-note")
            assert entry["note"] in selected.inner_text() and entry["ref"] in selected.inner_text()
            assert selected.locator("time").get_attribute("datetime") == entry["at"]
            assert demo["projects"][entry["project"]]["name"] in loc("#cell-title").inner_text()
            assert stages[entry["stage"]] in loc("#cell-title").inner_text()
            page.keyboard.press("Escape")
            assert link.evaluate("el => el === document.activeElement")
        click('table [data-project="0"][data-stage="1"]')
        page.fill("#entry", "Keep the pipe accessible")
        page.fill("#reference", "Owner sketch 2")
        click("#append")
        loc(".archive-link").first.click()
        assert "Keep the pipe accessible" in loc(".selected-note").inner_text()
        click("#dismiss")
        original = next(i for i, e in enumerate(demo["activity"]) if "radiator pipe" in e["note"])
        loc(f'.archive-link[data-event="{original}"]').click()
        assert "Keep the pipe accessible" not in loc(".selected-note").inner_text()
        assert "radiator pipe" in loc(".selected-note").inner_text()
        click("#dismiss")
        assert "← Back to intake" in loc("#sample .action").inner_text()
        click("#sample .action")
        page.wait_for_selector(".sec-head")
        assert loc(".overview").evaluate("async e => {await e.decode(); return [e.naturalWidth,e.naturalHeight]}") == [1448, 1086]
        assert loc(".sec-head").count() == 6 and loc(".sources a").count() == 4
        click(".ribbon [data-open=table]")
        assert loc(".archive-link").count() == 14
        page.goto(origin)
        click("#demo")
        page.wait_for_selector("table .grid-cell")
        assert len(export()["activity"]) == 14
        assert "Keep the pipe accessible" in loc(".archive").inner_text()
        click('#sample a[href="index.html"]')
        click("#resume a")
        assert export() == updated
        page.evaluate("localStorage.clear()")
        page.goto(origin)
        click("#returning")
        page.wait_for_selector(".work")
        assert loc(".grid-cell").count() == 35
        assert not page.evaluate("localStorage.getItem('stb.home1.v1')")
        click("#sample .action")
        # The presentation stays on this page, including all four project examples.
        picker = loc(".tour-controls select")
        picker.locator("option").first.wait_for(state="attached")
        assert picker.locator("option").count() == 30
        assert loc(".story-slide").count() == 18
        assert loc(".story-slide .case").count() == 6
        assert "One continuous data stream" in loc("#custody").inner_text()
        before = page.evaluate("localStorage.getItem('stb.sample.home1')")
        for i in range(1, 30):
            click("[data-next]")
            assert picker.input_value() == str(i), (i, picker.input_value())
            fits()
        assert loc("[data-next]").is_disabled()
        assert loc(".proj[data-type=Patio]").evaluate("e => e.getBoundingClientRect().top < innerHeight")
        click("[data-prev]")
        assert picker.input_value() == "28"
        picker.select_option("2")
        assert loc("#layers").evaluate("e => e.getBoundingClientRect().top < 80")
        loc("#fulfillment").evaluate("e => e.scrollIntoView()")
        page.wait_for_function("document.querySelector('.tour-controls select').value === '15'")
        picker.select_option("19")
        assert loc("#baseline").evaluate("e => e.getBoundingClientRect().top < 80")
        assert page.evaluate("localStorage.getItem('stb.sample.home1')") == before
        assert not page.evaluate("localStorage.getItem('stb.home1.v1')")
        picker.select_option("0")
        click(".ribbon .close-home")
        page.wait_for_selector("#returning")
        assert not errors, errors
        print("PASS", width, height)
        page.close()
    browser.close()
