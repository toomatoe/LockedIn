"""Requires the full Playwright Chromium build with extension support."""
import os
from zipfile import ZipFile
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

archive = Path(__file__).resolve().parents[1] / "LockedIn.zip"
with sync_playwright() as pw, TemporaryDirectory() as folder:
    app = Path(folder) / "LockedIn"
    with ZipFile(archive) as package:
        assert package.testzip() is None
        package.extractall(app)
    context = pw.chromium.launch_persistent_context(
        str(Path(folder)/"profile"), executable_path=os.getenv("CHROMIUM"), channel="chromium", headless=True,
        args=[f"--disable-extensions-except={app}", f"--load-extension={app}"])
    worker = (context.service_workers or [context.wait_for_event("serviceworker",timeout=10000)])[0]
    url = worker.url.rsplit("/",1)[0]+"/index.html"
    desk, panel = context.new_page(), context.new_page()
    desk.goto(url+"?desk")
    panel.goto(url)
    assert worker.evaluate("async()=> (await chrome.sidePanel.getOptions({})).path")=="index.html"
    desk.fill("#notes","Hello")
    panel.wait_for_function("document.querySelector('#notes').value==='Hello'")
    worker.evaluate("""async()=>chrome.storage.local.set({'clip:test':{
        project:'Study',title:'Source',quote:'Test passage',url:'https://example.org/'}})""")
    for page in (desk,panel):
        page.wait_for_function("document.querySelector('#notes').value.includes('Test passage')")
        assert page.input_value("#notes").count("Test passage")==1
    panel.click("#start")
    desk.wait_for_function("document.querySelector('#start').textContent==='Pause'")
    assert worker.evaluate("async()=>Boolean(await chrome.alarms.get('bell'))")
    desk.click("#start")
    panel.wait_for_function("document.querySelector('#start').textContent==='Resume'")
    context.close()
    print("Extension storage, side panel registration, clip routing and alarm passed")
