# Meridian · Hollow Sun 4.0

Fly a winged suit through a city wrapped around a star engine. Rescue the barge, align the mirror banks and take back the foundry in any order. Each district grants a permanent upgrade. Five lost recordings unlock a second ending.

## Windows x64

Download **HollowSun-Windows-x64.zip**, choose **Extract All** and launch **Meridian.exe**. It runs offline without an installer, Blender or the Godot editor. This independent build is unsigned. If Windows flags the download, check the archive against the release checksums before deciding whether to run it.

Select **New Campaign**. Press **Tab** to choose a destination, then **F** to link when you reach it. Try the Lifeline first. Stay close to the barge, hold J to fire and spend boost on repairs with F.

| Input | Action |
| --- | --- |
| WASD, Space, X | Fly, climb, descend |
| Right drag or arrows | Look around |
| Shift, R | Boost, toggle cruise |
| Tab, F | Flight chart, interact or repair |
| Left mouse or J, C | Pulse, toggle target tracking |
| Q, E | Scan and stun, deploy barrier |
| V, M, F11 | Visor, mute, fullscreen |
| Esc or P | Pause and access assist or reduced resolution |

For the Warden, match the height of each lock, destroy the guards, then raise the barrier just before the gaze hits. Fire while the eye is exposed.

Progress saves in the Godot user folder under %APPDATA%/Godot/app_userdata/Meridian Hollow Sun. Continue restores district checkpoints, mirror settings, seals, modules, recordings and boss phases. An unfinished escort restarts at the dock. Browser saves stay separate.

## Editable models and source

**HollowSun-Blender.zip** contains the editable master in dist/HollowSun.blend, seven game models in native/assets and the generation script. In Blender, select a part in the Outliner and use View > Frame Selected. The pilot is much smaller than the architecture.

To rebuild from the repository, use Blender 4.0 and Godot 4.5.1 with matching export templates. From the repository root run the following commands. Regenerating replaces the master and GLBs, so save manual edits separately.

~~~sh
blender -b --factory-startup --python-exit-code 1 --python workshop/model.py
godot --headless --path native --import
godot --headless --path native -- --verify
godot --path native
godot --headless --path native --export-release "Windows Desktop" ../dist/Meridian.exe
~~~

The release workflow renders three views on Linux and runs a headless campaign test inside the exported Windows executable. The Windows archive includes the Godot and font notices.
