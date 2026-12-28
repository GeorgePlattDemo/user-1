"""Run from repository root with Python, Playwright and Chromium."""
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright

server = ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler)
Thread(target=server.serve_forever, daemon=True).start()
origin = 'http://127.0.0.1:' + str(server.server_port)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    page = browser.new_page()
    page.set_default_timeout(3000)
    errors, external = [], []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.on('request', lambda r: external.append(r.url) if not r.url.startswith(origin) else None)
    page.goto(origin)
    click, fill = page.click, page.fill
    click('#home')
    assert page.locator('details[data-index]').count() == 6
    assert page.locator('progress').get_attribute('value') == '0'
    click('#helper')
    click('[data-index="2"] summary')
    page.wait_for_function("document.querySelector('#guide').textContent.includes('rough opening')")
    for value, status in [('34 inches', 'Reported'), ('35 inches', 'Conflicting')]:
        click('[data-index="2"] [data-edit="4"]')
        fill('#value', value)
        page.select_option('#status', status)
        fill('#ref', 'Inspection A')
        click('#saveFact')
    assert '1 conflicts' in page.inner_text('main')
    click('[data-index="4"] summary')
    click('[data-share="0"]')
    fill('#purpose', 'Example only')
    click('#setpref')
    click('[data-share="0"]')
    click('#lib')
    assert page.locator('[data-pick]').count() == 5
    click('[data-pick="2"]')
    fill('#name', 'Seat <script>example</script>')
    fill('#n7', 'Verify sill')
    click('#add')
    assert '0 active' in page.inner_text('main')
    click('[data-toggle="0"]')
    click('#confirm')
    assert 'Verify sill' in page.inner_text('table')
    assert page.locator('table a').get_attribute('href').endswith('/#projects')
    assert not page.locator('table script').count()
    assert page.locator('table .grid-cell').count() == 5
    for stage in range(5):
        click(f'[data-stage="{stage}"]')
        assert page.locator('#cell aside').is_visible()
        click('#dismiss')
    for stage, note in [(1,'Original opening'),(2,'Supplier question'),(1,'Finished sill')]:
        click(f'[data-stage="{stage}"]')
        if stage == 2:
            page.select_option('#basis','1')
        fill('#entry',note)
        click('#append')
    click('[data-stage="2"]')
    assert 'Earlier design' in page.inner_text('#cell')
    click('#dismiss')
    click('#new')
    page.select_option('#type','Windows')
    fill('#name','Window replacement')
    click('#add')
    click('[data-toggle="1"]')
    click('#table')
    assert page.locator('table .grid-cell').count()==10
    click('[data-project="1"][data-stage="2"]')
    assert 'Supplier question' not in page.inner_text('#cell')
    assert page.locator('#basis option').count()==1
    click('#dismiss')
    with page.expect_download() as result:
        click('#export')
    path = result.value.path()
    data = json.loads(path.read_text())
    assert [f['value'] for f in data['facts']] == ['34 inches', '35 inches']
    assert data['confirmations'][0]['active'] == [0]
    assert not data['preferences'][-1]['enabled']
    page.reload()
    click('#table')
    assert 'Verify sill' in page.inner_text('table')
    page.set_input_files('#upload',dict(name='invalid.json',mimeType='application/json',buffer=b'{}'))
    page.wait_for_selector('text=Import rejected',state='visible')
    assert 'Verify sill' in page.inner_text('table')
    page.evaluate('localStorage.clear()')
    page.reload()
    click('#home')
    page.on('dialog', lambda d: d.accept())
    page.set_input_files('#upload',path)
    page.wait_for_selector('text=Imported local record')
    click('#table')
    assert 'Verify sill' in page.inner_text('table')
    assert 'Earlier design' in page.inner_text('.archive')
    assert len(data['activity'])==3
    page.set_viewport_size(dict(width=390,height=820))
    for selector in ['#table','#lib','#home']:
        click(selector)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    original = page.evaluate("localStorage.getItem('stb.home1.v1')")
    click('#sample a')
    page.wait_for_selector('#help')
    assert page.locator('.sec-head').count()==6
    assert page.locator('.pick').count()==7
    assert page.locator('.perm.on').count()==0
    assert '7868-43-2291' in page.inner_text('body')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    click('#help')
    assert page.locator('.advice:visible').count()==6
    for item in ['roof','facade','interior']:
        click(f'[data-report="{item}"]')
    assert '67%' in page.inner_text('#pct')
    page.locator('.field input').nth(1).fill('Replace openings')
    page.locator('.pick').nth(2).select_option(index=2)
    page.locator('.perm').first.click()
    page.locator('[data-open="table"]').last.click()
    page.wait_for_selector('table')
    assert page.locator('tbody tr').count()==4
    assert page.locator('table .grid-cell').count()==0
    click('table [data-toggle="1"]')
    assert page.locator('table .grid-cell').count()==5
    click('table [data-stage="0"]')
    fill('#entry','Compare frames')
    click('#append')
    click('#sample a')
    page.wait_for_selector('#help')
    assert page.locator('.pick').nth(2).input_value()=='Full-frame tear-out'
    assert page.locator('.perm.on').count()==1
    assert page.locator('.field input').nth(1).input_value()=='Replace openings'
    page.locator('[data-open="table"]').first.click()
    page.wait_for_selector('table')
    assert 'Compare frames' in page.inner_text('.archive')
    assert 'Full-frame tear-out' in page.inner_text('main')
    with page.expect_download() as demo:
        click('#export')
    example=json.loads(demo.value.path().read_text())
    assert len(example['projects'])==4 and len(example['activity'])==1
    assert any(f['key']=='Roof area and pitch' and f['status']=='Estimated' for f in example['facts'])
    assert page.evaluate("localStorage.getItem('stb.home1.v1')")==original
    page.goto(origin)
    click('#table')
    assert 'Verify sill' in page.inner_text('table')
    assert not external and not errors, (external,errors)
    browser.close()
server.shutdown()
print('PASS • intake, evidence, privacy, projects, reload, export, import and mobile width')
