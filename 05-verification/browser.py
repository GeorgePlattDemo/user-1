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
    page.on('dialog', lambda d: d.accept())
    page.set_input_files('#upload',path)
    page.wait_for_selector('text=Imported local record')
    click('#table')
    assert 'Verify sill' in page.inner_text('table')
    page.set_viewport_size(dict(width=390,height=820))
    for selector in ['#table','#lib','#home']:
        click(selector)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not external and not errors, (external,errors)
    browser.close()
server.shutdown()
print('PASS • intake, evidence, privacy, projects, reload, export, import and mobile width')
