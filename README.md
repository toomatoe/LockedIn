# LockedIn

A quiet desk that stays beside the page you’re studying. Keep a separate goal, source list, scratchpad, agenda and daily journal for each course or personal project.

![LockedIn desktop](desk.jpg)

**[Download LockedIn.zip](https://github.com/toomatoe/LockedIn/releases/latest/download/LockedIn.zip)** · [All releases](https://github.com/toomatoe/LockedIn/releases)

## Windows setup

Download **LockedIn.zip** under Assets. Right-click the ZIP, choose **Extract All**, and keep the extracted folder in a permanent location such as Documents.

1. In Edge open `edge://extensions`. In Chrome open `chrome://extensions`.
2. Enable **Developer mode**, choose **Load unpacked**, and select the extracted folder containing **manifest.json**.
3. The desk opens automatically. Pin the fox icon to open the side panel anytime. Click **Blackboard** on the desk and sign in normally.

No server, terminal, developer account or Spotify key is needed. The extension runs locally. Use the fox menu on the desk to export backups before moving the folder or uninstalling. To update, extract the new files over the existing folder, then click **Reload** on the extensions page.

The GitHub **Source code** archives are for development. If you use one, select the **app** subfolder in step 2.

## Moving from Fernside

Export your data from the old fox menu first. In LockedIn choose the fox, then **Restore backup**. Review the workspace and session counts before replacing data. A running timer is never imported. Keep the original until you have checked your notes.

## One session

- Choose **Study** for UofL Blackboard, Drive and GitHub. Click the workspace name to create a desk for a course or switch to **Personal projects**. Enter a concrete outcome in the question above the clock.
- Open Blackboard from Sources. Use normal UofL sign-in and Duo. Right-click a page, link or selected passage and choose **Save to LockedIn**. Selections go into the scratchpad with a source URL. Avoid saving temporary sign-in links. Clicking a source again focuses the tab you opened, even if you navigated within it. Close that tab to start from its original URL again.
- Try **Recall** beside Scratchpad. Explain the idea from memory, compare it with your hidden notes and write down what you missed. Save the result in today's journal. The draft survives a reload. This optional exercise draws on [research into retrieval practice](https://pubmed.ncbi.nlm.nih.gov/21252317/).
- **Planner** shows a monthly calendar. A dot marks unfinished tasks. Select a date to filter the agenda and prefill the due date, or choose All dates. The planner accepts tasks and .ics files. To use Blackboard, export or download your shared calendar as an .ics file, then choose that file. Import adds unique title/date pairs to this desk. Repeating events contribute the first date only. UTC timestamps use the computer’s local date, other timestamps keep the written date. Changes and cancellations do not sync. Click Focus to move a task onto the clock. Check it off yourself when finished.
- Try 25 minutes for review, 50 for a bigger block, Open for uninterrupted work, or choose 1–240 minutes. The timer counts wall time including sleep, excludes pauses and caps timed sessions at the target. Finishing pauses the timer. Leave a reflection and next action, then save or take a five-minute break. Your next action becomes the next desk goal. Insights counts saved focus time by local completion day across desks. The journal shows reflections by workspace and date.
- Open the music icon to load Spotify Deep Focus or paste a Spotify share URL. Hiding Sound keeps audio running in that view. Spotify may require sign-in, protected content or cookies and may limit embeds to previews. Use Spotify Web Player for full playback where supported. Rain is synthesized locally. Keep the playing view open. The timer badge works through extension alarms. A soft chime depends on an open audio-enabled view.
- Click the fox to change avatars, dim the landscape or export your data. Local storage is unencrypted, tied to this browser profile and cleared on uninstall. Backups can be restored from the same menu. Avoid editing two views at exactly the same time, since the latest write wins.

## Design notes

A standard dashboard cannot keep controls next to arbitrary top-level pages. A Windows WebView2 shell would add another browser profile to manage. A Manifest V3 side panel lets existing logins, PDFs and web apps keep their own navigation while the same desk remains accessible. There are no content scripts or all-sites permissions. Context-menu data is collected only on demand. The app contacts Spotify when Sound loads, and opens destinations you choose.

The still scene has a dimmer, with no animated rewards. The evidence on nature and attention is modest. A student break study gave no clear reason to force a single interval, so the timer never interrupts an open session. The handoff from one session to the next is the main feature.

- [Chrome side panel](https://developer.chrome.com/docs/extensions/reference/api/sidePanel) and [Edge sidebar](https://learn.microsoft.com/en-us/microsoft-edge/extensions/developer-guide/sidebar)
- [UofL Blackboard entry](https://delphi.louisville.edu/blackboard/blackboard-ultra-support/getting-started-blackboard) and [calendar sharing](https://help.anthology.com/blackboard/instructor/en/getting-started/navigate-outside-a-course/calendar.html)
- [Spotify embed limitations](https://developer.spotify.com/partner/documentation/embeds/tutorials/troubleshooting)
- [Student break strategies](https://pmc.ncbi.nlm.nih.gov/articles/PMC12292963/) and [nature exposure meta-analysis](https://doi.org/10.1016/j.jenvp.2025.102632)

## Development

Run Node 22 or newer and Python 3.12 with Playwright for tests. Application files work without a build.

~~~sh
node --test tests/core.test.js tests/worker.test.js
python -m pip install playwright==1.56.0
python -m playwright install chromium
python tests/smoke.py
python tests/views.py
python scripts/package.py
python tests/extension.py
~~~

The views test uses two pages and simulated Chrome APIs. The last test requires full Chromium and checks extension registration, side panel page synchronization, clipping and alarm scheduling. Manually check the native toolbar click, real SSO, Spotify playback and window switching on the target browser.

