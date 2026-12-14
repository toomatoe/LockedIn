"""Two real browser pages with a stub for the Chrome-only extension APIs."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url = (Path(__file__).resolve().parents[1] / 'app/index.html').as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--disable-gpu"])
    context = browser.new_context()
    context.add_init_script("""
    window.chrome ??= {};
    Object.assign(window.chrome, {
      runtime:{id:"test"},
      windows:{getCurrent:async()=>({id:1})},
      action:{setBadgeText(){}},
      alarms:{create(){},clear(){}},
      storage:{local:{
        async get(){return JSON.parse(localStorage.getItem('queue')||'{}')},
        async set(){},
        async remove(){localStorage.removeItem('queue')},
        onChanged:{addListener(listener){window.clipListener=listener}}
      }}
    });
    """)
    context.set_default_timeout(4000)
    desk,panel=context.new_page(),context.new_page()
    errors=[]
    for view in (desk,panel):
        view.on("pageerror",lambda exc: errors.append(str(exc)))
    desk.goto(url+"?desk")
    panel.goto(url)
    panel.set_viewport_size({"width":350,"height":830})
    assert panel.is_visible("#expand") and desk.is_visible("#panel")
    desk.fill("#notes","My notes")
    panel.wait_for_function("document.querySelector('#notes').value==='My notes'")
    panel.click("#start")
    desk.wait_for_function("document.querySelector('#start').textContent==='Pause'")
    desk.click("#start")
    panel.wait_for_function("document.querySelector('#start').textContent==='Resume'")
    desk.evaluate("""localStorage.setItem('queue',JSON.stringify({
      'clip:1':{url:'https://example.org/',quote:'Test quotation',title:'Sample',project:'Study'}
    }))""")
    for view in (desk,panel):
        view.evaluate("window.clipListener({'clip:1':{newValue:true}})")
    for view in (desk,panel):
        view.wait_for_function("document.querySelector('#notes').value.includes('Test quotation')")
        assert view.input_value("#notes").count('Test quotation')==1
        assert view.locator('.source').count()==4
    assert not errors,errors
    print("Desk and panel synchronized notes, timer, clipped source and selection")
