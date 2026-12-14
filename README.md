# Meridian · Hollow Sun

A third-person flight adventure in a cylindrical city built around a star engine. Fly through the industrial intake, past the residential stacks and into the Warden’s crown chamber.

[Download Windows x64](https://github.com/toomatoe/LockedIn/releases/download/v4.0.0/HollowSun-Windows-x64.zip) · [Editable Blender models](https://github.com/toomatoe/LockedIn/releases/download/v4.0.0/HollowSun-Blender.zip) · [Windows guide and build instructions](DESKTOP.md)

Extract the Windows ZIP and launch **Meridian.exe**. Choose **New Campaign** and press **Tab** to pick your first district. Press **F** when you reach the beacon.

![Windows edition title screen](shots/desktop.jpg)

## Inside the vault

- **The Lifeline.** Escort a civilian barge through three waves of interceptors. Keep pace, protect its hull and balance boosting with repair costs.
- **Mirror Choir.** Route light through three banks of linked mirrors. Neighboring controls rotate together.
- **Black Foundry.** Capture three seals under fire. A partial link pauses when you leave the field.
- **The Warden.** Break two side locks and climb to the third. Survive the guard swarm, then time your barrier to reflect the gaze and expose the central eye. Evade shock fronts by moving above 710 m or below 630 m.
- **Flight archive.** Recover five recorders for an additional choice at the end. Choose three of four permanent modules as you restore the city.

![Flight in the lower vault](shots/flight.jpg)
![The Warden](shots/crown.jpg)

## Browser edition 3.0.1

[Download the offline HTML](https://github.com/toomatoe/LockedIn/releases/download/v3.0.1/Meridian.html) · [Browser screenshots](VISUALS.md)

**Hollow Sun** is a standalone 3D flight campaign inside a city-sized stellar engine. Download **Meridian.html** under Assets and double-click it in a desktop browser with WebGL 2 and hardware acceleration. No installer, server, account or internet access is required.

Select **New campaign**. Press **Tab** to select an operation and engage cruise, then press **F** at the beacon. The three missions can be completed in any order. Try the Mirror Choir first for a quiet start.

| Controls | Action |
|---|---|
| WASD · Space · X | Fly horizontally, climb, descend |
| Right drag or arrows · V | Turn and look around, switch between chase and visor cameras |
| Shift · R | Boost, toggle cruise to the objective |
| Tab · F | Flight chart, interact or spend 25 boost to repair a nearby barge |
| Left click or J · C | Hold to pulse the nearest valid target, toggle tracking |
| Q · E | Scan and briefly stun nearby drones, raise the barrier |
| Esc or P · M | Pause, toggle audio |

The radar shows the flight channel from above. Its triangle is your suit. Orange means your objective, blue means an available dock, red marks drones, and small gold dots mark recorders. Manual steering interrupts cruise. You can change resolution and enable reduced damage in Pilot guide.

Progress saves locally in the same browser and file location. Resume at a dock with cleared districts, installed upgrades, recordings, mirror settings, captured seals and Warden phases intact. Incomplete escorts and active combat restart. Private browsing and file storage restrictions can prevent saving. This campaign has a separate save from the original platformer.

## Build and test the browser edition

Use Node 22. The release is one HTML file that includes Three.js, Barlow Condensed, Space Grotesk and their licenses. Geometry, textures and audio are generated locally.

~~~sh
npm ci
npm test
npm run build
python -m pip install playwright==1.56.0
python -m playwright install chromium
python tests/browser.py
~~~

Open **dist/Meridian.html**. Simulation tests exercise all six district orders, all five recordings, the Warden and recovery. The browser test starts the release offline and checks flight controls and save handling. GitHub Actions runs both suites on Windows and Linux before release.

The [original Meridian platformer](https://github.com/toomatoe/LockedIn/releases/tag/v2.0.0) and [LockedIn study extension](https://github.com/toomatoe/LockedIn/releases/tag/v1.2.0) remain separate downloads.
