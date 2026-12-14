"""Run with Playwright and Chromium. No network or personal accounts required."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

app = Path(__file__).resolve().parents[1] / "app"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--disable-gpu"])
    page = browser.new_page(viewport={"width":1440,"height":900})
    page.set_default_timeout(3000)
    errors=[]
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.route("https://**/*",lambda route: route.abort())
    page.goto((app/"index.html").as_uri())
    page.fill("#goal","Read about attention")
    page.fill("#notes","Queries, keys, values")
    page.click("#recall")
    assert not page.is_visible("#notes")
    page.fill(".recall-answer","Attention weights the values")
    page.reload()
    page.click("#recall")
    assert page.input_value(".recall-answer")=="Attention weights the values"
    page.get_by_text("Compare with notes").click()
    assert page.inner_text(".recall-reference")=="Queries, keys, values"
    page.fill("dialog textarea:last-of-type","Check the scaling factor")
    page.get_by_text("Save to journal").click()
    assert page.is_visible("#notes")
    page.click("#journal")
    assert "Check the scaling factor" in page.input_value("dialog textarea")
    page.click("#close")
    page.click("#start")
    page.wait_for_timeout(1150)
    page.click("#start")
    assert page.inner_text("#start")=="Resume"
    page.reload()
    assert page.input_value("#notes")=="Queries, keys, values"
    page.click("#finish")
    page.fill("dialog textarea","Tested attention")
    page.fill("dialog input","Read about masks")
    page.get_by_text("Save session",exact=True).click()
    assert page.input_value("#goal")=="Read about masks"
    assert "1 session" in page.inner_text("#today")
    page.click("#journal")
    assert "Tested attention" in page.inner_text("#content")
    page.click("#close")
    page.click("#workspace")
    page.get_by_text("Personal projects").click()
    assert page.input_value("#notes")==""
    page.click("#add")
    page.fill("dialog input[type=url]","https://example.org/")
    page.get_by_text("Save source").click()
    assert "example.org" in page.inner_text("#links")
    page.click("#planner")
    page.get_by_role("button",name="Next month").click()
    cell=page.locator(".month button").first
    selected=cell.get_attribute("data-date")
    cell.click()
    assert page.input_value("dialog input[type=date]")==selected
    page.get_by_text("All dates").click()
    fixture=b"BEGIN:VEVENT\nSUMMARY:Read chapter 4\nDTSTART:20261216T030000Z\nEND:VEVENT"
    for _ in range(2):
        page.set_input_files("dialog input[type=file]",{"name":"demo.ics","mimeType":"text/calendar","buffer":fixture})
        page.wait_for_selector("dialog input[type=checkbox]")
    assert page.locator("dialog input[type=checkbox]").count()==1
    page.get_by_text("Focus",exact=True).click()
    assert page.input_value("#goal")=="Read chapter 4"
    page.click("#sound")
    assert page.get_attribute("#embed iframe","src").startswith("https://open.spotify.com/embed/playlist/")
    page.click("#noise")
    page.click("#noise")
    page.click("#hide")
    page.click('[data-min="custom"]')
    page.fill("dialog input","35")
    page.get_by_text("Set timer").click()
    assert page.inner_text("#time")=="35:00"
    page.click('[data-min="0"]')
    assert page.inner_text("#time")=="00:00"
    page.evaluate("document.body.classList.add('panel')")
    for w in (320,350,415,768,1024,1440):
        page.set_viewport_size(dict(width=w,height=800))
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), w
    assert not errors,errors
    print("Desktop, panel layouts, sessions, projects, planner, audio controls and journal passed")
    page.set_viewport_size(dict(width=1100,height=850))
    page.click("#profile")
    with page.expect_download() as export:
        page.get_by_text("Export data (.json)").click()
    backup=export.value.path().read_bytes()
    page.click("#close")
    page.fill("#notes","Do not lose this")
    page.click("#profile")
    page.get_by_text("Restore backup").click()
    page.set_input_files("dialog input[type=file]",{"name":"bad.json","mimeType":"application/json","buffer":b"{}"})
    page.wait_for_selector("#toast:has-text('Choose a valid')")
    assert page.input_value("#notes")=="Do not lose this"
    page.set_input_files("dialog input[type=file]",{"name":"backup.json","mimeType":"application/json","buffer":backup})
    page.get_by_text("Replace local data").click()
    assert page.input_value("#notes")==""
    assert "1 session" in page.inner_text("#today")
    assert not errors, errors
    print("Backup round trip and invalid input rejection passed")
