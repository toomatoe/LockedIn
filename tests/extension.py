"""Requires the full Playwright Chromium build with extension support."""
import os
import re
from zipfile import ZipFile
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect

archive = Path(__file__).resolve().parents[1] / "LockedIn.zip"
with TemporaryDirectory(ignore_cleanup_errors=True) as folder, sync_playwright() as pw:
    app = Path(folder) / "LockedIn"
    with ZipFile(archive) as package:
        assert package.testzip() is None
        package.extractall(app)
    context = pw.chromium.launch_persistent_context(
        str(Path(folder)/"profile"), executable_path=os.getenv("CHROMIUM"), channel="chromium", headless=True,
        args=[f"--disable-extensions-except={app}", f"--load-extension={app}"])
    worker = (context.service_workers or [context.wait_for_event("serviceworker",timeout=10000)])[0]
    url = worker.url.rsplit("/",1)[0]+"/index.html"
    for _ in range(100):
        desk=next((p for p in context.pages if p.url==url+"?desk"),None)
        if desk: break
        context.pages[0].wait_for_timeout(100)
    assert desk is not None, "Missing first-run desk"
    panel = context.new_page()
    panel.goto(url)
    assert worker.evaluate("async()=> (await chrome.sidePanel.getOptions({})).path")=="index.html"
    desk.fill("#notes","Hello")
    expect(panel.locator("#notes")).to_have_value("Hello")
    worker.evaluate("""async()=>chrome.storage.local.set({'clip:test':{
        project:'Study',title:'Source',quote:'Test passage',url:'https://example.org/'}})""")
    for page in (desk,panel):
        expect(page.locator("#notes")).to_have_value(re.compile("Test passage"))
        assert page.input_value("#notes").count("Test passage")==1
    panel.click("#start")
    expect(desk.locator("#start")).to_have_text("Pause")
    assert worker.evaluate("async()=>Boolean(await chrome.alarms.get('bell'))")
    desk.click("#start")
    expect(panel.locator("#start")).to_have_text("Resume")
    panel.click("#expand")
    expect(desk.locator("#start")).to_have_text("Resume")
    desk.reload()
    expect(desk.locator("#notes")).to_have_value(re.compile("Test passage"))
    assert len([p for p in context.pages if p.url == url+"?desk"]) == 1
    context.close()
    print("Extension storage, side panel registration, clip routing and alarm passed")
