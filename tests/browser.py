"""Offline smoke test of the actual release HTML with a real Chromium WebGL context."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

game = Path('dist/Meridian.html').resolve().as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=[
        '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    context = browser.new_context(offline=True, viewport=dict(width=820,height=550))
    page = context.new_page()
    page.set_default_timeout(75000)
    expect.set_options(timeout=30000)
    errors, network = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    page.on('request', lambda r: network.append(r.url) if r.url.startswith('http') else None)
    page.goto(game)
    def click(label):
        page.get_by_role('button',name=label,exact=True).click()
    def slot():
        return page.evaluate("JSON.parse(localStorage.getItem('meridian.hollow.3')).slot")
    expect(page.locator('#title')).to_have_text('HOLLOW SUN')
    click('Pilot guide')
    click('Resolution · Auto')
    click('Assist · Off')
    click('Back')
    click('New campaign')
    expect(page.locator('#hud')).to_be_visible()
    page.keyboard.down('Space')
    page.wait_for_function('parseInt(document.querySelector("#alt").textContent)>234')
    page.keyboard.up('Space')
    page.keyboard.press('v')
    expect(page.locator('#reticle')).to_be_visible()
    page.keyboard.press('Tab')
    expect(page.locator('#title')).to_have_text('Flight chart')
    click('Back')
    page.keyboard.press('e')
    expect(page.locator("#reticle.shield")).to_be_visible()
    page.keyboard.press('p')
    expect(page.locator('#title')).to_have_text('Paused')
    click('Save and exit')
    before=slot()
    assert before['time']>0
    click('Pilot guide')
    click('Assist · On')
    click('Back')
    assert before==slot()
    page.reload()
    click('Continue flight')
    expect(page.locator('#task')).to_have_text('The Lifeline')
    page.keyboard.press('Escape')
    click('Pilot guide')
    expect(page.get_by_role('button',name="Assist · Off")).to_be_visible()
    assert not errors, errors
    assert not network, network
    assert page.evaluate('typeof window.testFlight')=='undefined'
    print('Offline launch, flight, camera, chart, save, reload, assist and pause passed')
    browser.close()
