"""Exercise the exact standalone file with the network disabled."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

game = Path('dist/Meridian.html').resolve().as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=[
        '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    context = browser.new_context(offline=True, viewport=dict(width=800,height=500))
    page = context.new_page()
    page.set_default_timeout(60000)
    errors, network = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    page.on('request', lambda r: network.append(r.url) if r.url.startswith('http') else None)
    page.goto(game)
    def click(label):
        page.get_by_text(label,exact=True).click()
    expect(page.locator('#title')).to_have_text('MERIDIAN')
    click('Controls & settings')
    click('Resolution · Auto')
    click('Assist · Off')
    click('Back')
    click('Begin ascent')
    expect(page.locator('#hud')).to_be_visible()
    page.keyboard.down('w')
    page.wait_for_function('document.querySelector("#progress b").style.width !== "1%"')
    page.keyboard.up('w')
    page.keyboard.press('Space')
    page.keyboard.press('Shift')
    page.keyboard.press('p')
    expect(page.locator('#title')).to_have_text('PAUSED')
    click('Save and exit')
    before = page.evaluate("JSON.parse(localStorage.getItem('meridian.2')).progress")
    click('Controls & settings')
    click('Assist · On')
    click('Assist · Off')
    click('Back')
    assert before==page.evaluate("JSON.parse(localStorage.getItem('meridian.2')).progress")
    page.reload()
    click('Continue · 01')
    expect(page.locator('#objective')).to_have_text('Wake the freight lift')
    page.keyboard.press('Escape')
    click('Controls & settings')
    expect(page.get_by_role('button',name="Assist · On")).to_be_visible()
    assert not errors, errors
    assert not network, network
    assert page.evaluate('typeof window.session')=='undefined'
    print('Offline launch, movement, save, reload, assist and pause passed')
    browser.close()
