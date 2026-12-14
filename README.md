# MERIDIAN

A third-person platformer about delivering the last signal through a sunless city. Traverse layered skyways, fly the magnetic lifts and piece together the stories of the people who lived below.

[**Download Meridian.html**](https://github.com/toomatoe/LockedIn/releases/download/v2.0.0/Meridian.html) · [Release notes](https://github.com/toomatoe/LockedIn/releases/tag/v2.0.0)

![Meridian at the edge of the Undertide](preview.jpg)

**Meridian** is a third-person ascent through a city built around an artificial sun.

Download **Meridian.html** under Assets and open the downloaded file in Edge or Chrome on a desktop with hardware acceleration enabled. The game, music, fonts and scenery are packed into this one file. No extension, account, server or internet connection is needed to play.

- Move with **WASD**, jump with **Space**, and dash with **Shift**. Jump near a ledge, then dash in the air for long gaps.
- Drag to look around or use the arrow keys. **C** centers the camera, **R** retries, **P** pauses and **M** toggles sound.
- Reach the ring at the far end of each district. Cyan pylons are checkpoints. Amber ramps launch you automatically. Red floors collapse.
- In the two flight sections, use **W/S** for up/down and **A/D** for left/right. Collect gold rings for a better score.
- Find all nine echoes in one ascent for the second ending. Assist mode adds a second jump and stabilizes red floors.

Keep the file in the same location and browser profile for local saves. Private browsing, storage restrictions, renaming or moving the file can affect saves. The old study extension is separate and is not needed.

## Development

Use Node 22 and run the following in the project directory.

~~~sh
npm ci
npm test
npm run build
~~~

Open **dist/Meridian.html** locally. The build inlines Three.js, the game, procedural textures and audio code, and the Latin subsets of Barlow Condensed and Space Grotesk. Licenses are embedded in the file. No CDN or server is used at runtime.

The simulation uses a fixed 120 Hz step and deterministic district layouts. The route tests steer the courier through every landing without teleportation. Browser tests use a real Chromium WebGL context in offline mode.

~~~sh
python -m pip install playwright==1.56.0
python -m playwright install chromium
python tests/browser.py
~~~

The previous LockedIn study extension remains available in [v1.2.0](https://github.com/toomatoe/LockedIn/releases/tag/v1.2.0). The game does not access its data.
