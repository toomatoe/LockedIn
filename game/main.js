import { Flight } from "./transfer.js";
import * as T from "three";
import { Run, zones, fresh, memories } from "./world.js";
import { city } from "./city.js";
import { pilot } from "./pilot.js";
import { tunnel } from "./flight.js";
import { audio, score, sound } from "./audio.js";
const $ = (id) => document.getElementById(id);
const canvas = $("view");
let renderer;
try {
  renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
} catch (e) {
  $("fatal").hidden = false;
  throw e;
}
const camera = new T.PerspectiveCamera(64, 1, 0.06, 850),
  aim = new T.Vector3(),
  marker = new T.Vector3();
let scene,
  updateCity,
  updatePilot,
  run,
  mode = "home",
  yaw = 0,
  pitch = 0.22,
  time = 0,
  last = 0,
  buffer = 0,
  notice = 0,
  transition = 0,
  zoom = 0,
  walk = 0,
  drag = false;
const down = new Set();
let flight, flyScene, drawFlight;
let jump = false,
  dash = false,
  gameJump = false,
  gameDash = false;
const KEY = "meridian.2";
function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}
const profile = read();
let muted = !!profile.muted,
  assist = !!profile.assist,
  quality = profile.quality || "Auto",
  storage = true;
function save() {
  if (run && !run.data.complete && ["play", "flight", "lift"].includes(mode))
    profile.progress = run.data;
  Object.assign(profile, { muted, assist, quality });
  try {
    localStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    storage = false;
  }
}
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(
    quality === "Low"
      ? 0.65
      : quality === "High"
        ? Math.min(devicePixelRatio, 2)
        : Math.min(devicePixelRatio, 1.25, 1600 / innerWidth),
  );
  renderer.setSize(innerWidth, innerHeight, false);
}
addEventListener("resize", resize);
resize();
function notify(message, seconds = 2) {
  $("toast").textContent = message;
  notice = seconds;
}
function event(name, id) {
  sound(name);
  if (name === "echo") {
    notify(memories[id], 5);
    save();
  }
  if (name === "save") {
    notify("Signal anchored  /  Checkpoint saved");
    save();
  }
  if (name === "fall") {
    notify("Signal restored", 1.1);
    yaw = 0;
    pitch = 0.22;
    save();
  }
  if (name === "spring") notify("Updraft  /  Steer in the air", 1.2);
  if (name === "gate") {
    transition = 0;
    mode = "lift";
    clearInput();
    notify(
      run.data.zone === 2 ? "Meridian online" : "Lift connected  /  Ascending",
      3,
    );
  }
}
function release(scene) {
  const resources = new Set();
  scene.traverse((o) => {
    if (o.geometry) resources.add(o.geometry);
    if (o.material) {
      resources.add(o.material);
      if (o.material.map?.image?.width === 256) resources.add(o.material.map);
    }
    if (o.isInstancedMesh) o.dispose();
  });
  resources.forEach((r) => r.dispose());
}
function closeFlight() {
  if (flyScene) release(flyScene);
  flight = flyScene = drawFlight = null;
}
function enterFlight() {
  closeFlight();
  const d = run.data;
  flight = new Flight(d.zone);
  flyScene = new T.Scene();
  drawFlight = tunnel(flyScene, d.zone);
  d.inLift = true;
  mode = "flight";
  clearInput();
  $("sector").textContent = "Transfer  /  0" + (d.zone + 1);
  $("objective").textContent = "Catch the signal rings";
  $("mark").hidden = true;
  $("hint").textContent = "WASD   Steer    /    Fly through gold rings";
  notify("Magnetic ascent   /   W up · S down · A and D steer", 2.5);
  save();
}
function flightFrame(dt) {
  const d = run.data,
    f = flight;
  const pad = navigator.getGamepads?.()?.[0];
  const key = (k) => Number(down.has(k));
  const v = (n) => (Math.abs(pad?.axes[n] || 0) > 0.2 ? pad.axes[n] : 0);
  const x =
    key("KeyD") + key("ArrowRight") - key("KeyA") - key("ArrowLeft") + v(0);
  const y =
    key("KeyW") + key("ArrowUp") - key("KeyS") - key("ArrowDown") - v(1);
  d.seconds += dt;
  const result = f.step(
    dt,
    Math.max(-1, Math.min(1, x)),
    Math.max(-1, Math.min(1, y)),
  );
  if (result === "end") {
    d.rings = (d.rings || 0) + f.hits;
    delete d.inLift;
    arrive();
    return;
  }
  notice -= dt;
  if (notice <= 0) $("toast").textContent = "";
  if (result === "hit") {
    sound("echo");
    notify("Signal caught   /   " + f.hits + " of 6", 0.85);
  }
  $("progress").firstElementChild.style.width = (f.time / 15.1) * 100 + "%";
  $("charge").textContent = "◇   " + f.hits + " / 6 rings";
  $("charge").style.opacity = 1;
  $("timer").textContent = fmt(d.seconds);
  $("height").textContent =
    Math.round(
      T.MathUtils.lerp(
        zones[d.zone].height,
        zones[d.zone + 1].height,
        f.time / 15.1,
      ),
    ) + " m";
  score(d.zone, 14);
  drawFlight(f, camera, dt);
}
function load(data) {
  closeFlight();
  if (scene) release(scene);
  run = new Run(data, event);
  scene = new T.Scene();
  updateCity = city(scene, run);
  updatePilot = pilot(scene, run);
  yaw = 0;
  pitch = 0.22;
  zoom = 0;
  const z = zones[data.zone];
  $("sector").textContent = "0" + (data.zone + 1) + "  /  " + z.name;
  $("objective").textContent = z.task;
}
const fmt = (seconds) =>
  Math.floor(seconds / 60) +
  ":" +
  String(Math.floor(seconds) % 60).padStart(2, "0");
function clearInput() {
  down.clear();
  jump = false;
  dash = false;
  drag = false;
  buffer = 0;
}
function menu(kind, sub, title, desc, buttons) {
  mode = kind;
  clearInput();

  $("menu").hidden = false;
  $("hud").hidden = true;
  $("menu").classList.toggle("compact", kind !== "home");
  $("subtitle").textContent = sub;
  $("title").textContent = title;
  $("intro").textContent = desc;
  $("actions").replaceChildren(
    ...buttons.map(([label, action]) => {
      const b = document.createElement("button");
      b.textContent = label;
      b.setAttribute("aria-label", label);
      b.onclick = action;
      return b;
    }),
  );
}
function home() {
  const buttons = [];
  if (profile.progress)
    buttons.push([
      "Continue · 0" + (profile.progress.zone + 1),
      () => start(profile.progress),
    ]);
  buttons.push([
    "Begin ascent",
    () =>
      profile.progress
        ? menu(
            "confirm",
            "New expedition",
            "START OVER?",
            "This replaces your current checkpoint. Your best time stays saved.",
            [
              ["Keep progress", home],
              ["Start over", () => start(fresh())],
            ],
          )
        : start(fresh()),
  ]);
  buttons.push(["Controls & settings", () => settings(home)]);
  if (profile.best)
    buttons.push(["Archive · " + fmt(profile.best), () => archive(home)]);
  menu(
    "home",
    "A vertical odyssey",
    "MERIDIAN",
    "The city has forgotten the sunrise. Carry its last signal to the mirror above the clouds.",
    buttons,
  );
}
function pause() {
  if (mode !== "play" && mode !== "flight") return;
  save();
  audio(false);
  paused();
}
function paused() {
  menu(
    "pause",
    "Route suspended",
    "PAUSED",
    zones[run.data.zone].name +
      "   /   " +
      fmt(run.data.seconds) +
      "   /   " +
      run.data.echoes.length +
      " of 9 echoes",
    [
      ["Resume", play],
      ["Controls & settings", () => settings(paused)],
      ["Echo archive", () => archive(paused)],
      [
        flight ? "Retry flight" : "Return to checkpoint",
        () => {
          if (flight) enterFlight();
          else {
            run.spawn();
            yaw = 0;
            pitch = 0.22;
          }
          play();
        },
      ],
      [
        "Save and exit",
        () => {
          save();
          load(fresh());
          home();
        },
      ],
    ],
  );
}
function settings(back) {
  menu(
    "settings",
    "Field guide",
    "CONTROLS",
    "W A S D  /  Move      ·      Space  /  Jump      ·      Shift  /  Dash\nMouse drag or arrows  /  Look      ·      C  /  Recenter\nR  /  Retry checkpoint      ·      P or Esc  /  Pause\nGamepad: left and right sticks, A to jump, X to dash.\n\nCyan pylons save your climb. Amber chevrons launch you. Red floors collapse. Gather gold echoes for a second ending. Assist adds a second jump and stabilizes red floors.",
    [
      ["Back", back],
      [
        "Assist · " + (assist ? "On" : "Off"),
        () => {
          assist = !assist;
          if (assist) for (const b of run.blocks) b.collapse = 0;
          save();
          settings(back);
        },
      ],
      [
        "Resolution · " + quality,
        () => {
          quality = { Low: "Auto", Auto: "High", High: "Low" }[quality];
          resize();
          save();
          settings(back);
        },
      ],
    ],
  );
}
function archive(back) {
  const ids = [
    ...new Set([...(profile.echoes || []), ...run.data.echoes]),
  ].sort();
  menu(
    "archive",
    "Recorded voices",
    "ECHOES",
    ids.length
      ? ids.map((i) => memories[i]).join("\n\n")
      : "Approach the floating golden crystals to recover messages.",
    [["Back", back]],
  );
}
function start(data) {
  load(data);
  play();
  if (data.inLift) {
    enterFlight();
    return;
  }
  save();
  notify(
    storage
      ? zones[data.zone].story
      : "Browser storage unavailable. Keep this window open.",
    4.5,
  );
}
function play() {
  clearInput();
  mode = flight ? "flight" : "play";
  $("hud").hidden = false;
  $("menu").hidden = true;
  audio(!muted);
  last = performance.now();
}
function arrive() {
  const d = run.data;
  if (d.zone < 2) {
    d.zone++;
    d.save = 0;
    start(d);
  } else {
    d.complete = true;
    delete profile.progress;
    profile.echoes = [...new Set([...(profile.echoes || []), ...d.echoes])];
    profile.best = Math.min(profile.best || Infinity, d.seconds);
    save();
    audio(false);
    ending();
  }
}
function ending() {
  const d = run.data,
    all = d.echoes.length === 9;
  menu(
    "end",
    all ? "Ending II  /  The choir" : "Ending I  /  Daybreak",
    all ? "THE CITY SINGS" : "FIRST LIGHT",
    (all
      ? "All nine voices reach the mirror. For the first time, an answer comes back from beneath the water."
      : "The mirror turns. One by one the windows go dark as the first real sunrise reaches the city. Nine voices could carry the signal even farther.") +
      "\n\n" +
      fmt(d.seconds) +
      "   ·   " +
      d.falls +
      " falls   ·   " +
      d.echoes.length +
      " / 9 echoes   ·   " +
      (d.rings || 0) +
      " / 12 rings   ·   Best " +
      fmt(profile.best),
    [
      ["Climb again", () => start(fresh())],
      ["Read the archive", () => archive(ending)],
      [
        "Title screen",
        () => {
          load(fresh());
          home();
        },
      ],
    ],
  );
}
function toggleSound() {
  muted = !muted;
  audio(!muted);
  $("sound").textContent = "Sound · " + (muted ? "Off" : "On");
  save();
}
$("sound").textContent = "Sound · " + (muted ? "Off" : "On");
$("sound").onclick = toggleSound;
$("pause").onclick = pause;
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $("full").textContent = "Use F11";
  }
};
document.addEventListener(
  "fullscreenchange",
  () =>
    ($("full").textContent = document.fullscreenElement
      ? "Windowed"
      : "Fullscreen"),
);
addEventListener("keydown", (e) => {
  if (e.repeat) return;
  const k = e.code;
  if (k === "Escape" || k === "KeyP") {
    if (mode === "play" || mode === "flight") pause();
    else if (mode === "pause") play();
    return;
  }
  if (mode !== "play" && mode !== "flight") return;
  if (["Space", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(k))
    e.preventDefault();
  if (k === "KeyC") {
    yaw = 0;
    pitch = 0.22;
  }
  if (k === "KeyM") toggleSound();
  if (k === "KeyR" && flight) {
    enterFlight();
    return;
  }
  if (k === "KeyR") {
    run.spawn();
    yaw = 0;
    pitch = 0.22;
    notify("Back at checkpoint", 1);
  }
  if (k === "Space") jump = true;
  if (k === "ShiftLeft" || k === "ShiftRight") dash = true;
  down.add(k);
});
addEventListener("keyup", (e) => down.delete(e.code));
canvas.onpointerdown = (e) => {
  drag = true;
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointerup = () => (drag = false);
canvas.onpointercancel = () => (drag = false);
canvas.onpointermove = (e) => {
  if (drag && mode === "play") {
    yaw += e.movementX * 0.005;
    pitch = T.MathUtils.clamp(pitch + e.movementY * 0.004, -0.48, 1.08);
  }
};
addEventListener("blur", () => {
  clearInput();
  pause();
});
addEventListener("pagehide", () => {
  if (mode === "play" || mode === "lift" || mode === "flight") save();
});
function controls(dt) {
  const pad = navigator.getGamepads?.()?.[0];
  const axis = (n) => (Math.abs(pad?.axes[n] || 0) > 0.19 ? pad.axes[n] : 0);
  const btn = (n) => !!pad?.buttons[n]?.pressed;
  const key = (k) => Number(down.has(k));
  yaw += (key("ArrowRight") - key("ArrowLeft") + axis(2)) * dt * 2.3;
  pitch = T.MathUtils.clamp(
    pitch + (key("ArrowDown") - key("ArrowUp") + axis(3)) * dt * 1.55,
    -0.48,
    1.08,
  );
  const a = key("KeyD") - key("KeyA") + axis(0),
    b = key("KeyS") - key("KeyW") + axis(1),
    n = Math.max(1, Math.hypot(a, b));
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const k = {
    x: (a * c - b * s) / n,
    z: (a * s + b * c) / n,
    jump: jump || (btn(0) && !gameJump),
    dash: dash || (btn(2) && !gameDash),
    assist,
  };
  gameJump = btn(0);
  gameDash = btn(2);
  jump = false;
  dash = false;
  return k;
}
function hud(dt) {
  const p = run.p,
    d = run.data,
    z = zones[d.zone],
    goal = run.blocks.at(-1);
  $("count").textContent = "◇  " + d.echoes.length + " / 9";
  $("height").textContent = Math.round(z.height + p.y) + " m";
  $("timer").textContent = fmt(d.seconds);
  $("progress").firstElementChild.style.width =
    Math.max(1, Math.min(100, (p.z / goal.z) * 100)) + "%";
  $("charge").textContent = p.charge ? "◆  Dash ready" : "◇  Land to recharge";
  $("charge").style.opacity = p.charge ? "1" : ".65";
  const i = run.furthest,
    next = run.blocks[i + 1];
  $("hint").textContent =
    i === 0 && d.zone === 0
      ? "WASD   Move     /     SPACE   Jump     /     SHIFT   Dash"
      : next?.type === "spring"
        ? "AMBER   /   Automatic launch"
        : next?.type === "fragile"
          ? "RED   /   Keep moving"
          : i === 1 && d.zone === 0
            ? "GOLD   /   Collect echoes"
            : i === 4 && d.zone === 0
              ? "Long gap   /   Jump, then dash"
              : i === goal.i
                ? "Enter the ring"
                : "C   Recenter     /     P   Pause";
  notice -= dt;
  if (notice <= 0) $("toast").textContent = "";
  marker.set(goal.x, goal.y + 7, goal.z);
  const dist = marker.distanceTo(camera.position);
  marker.project(camera);
  $("mark").hidden =
    marker.z > 1 ||
    marker.z < 0 ||
    Math.abs(marker.x) > 0.9 ||
    Math.abs(marker.y) > 0.85 ||
    dist < 13;
  $("mark").style.left = (marker.x + 1) * 50 + "%";
  $("mark").style.top = (1 - marker.y) * 50 + "%";
  $("mark").lastElementChild.textContent =
    Math.round(Math.hypot(p.x - goal.x, p.z - goal.z)) + " m";
}
function frame(now) {
  const dt = Math.min(0.09, Math.max(0, (now - last) * 0.001));
  last = now;
  if (mode === "play") {
    buffer += dt;
    while (buffer >= 1 / 120 && mode === "play") {
      run.step(1 / 120, controls(1 / 120));
      buffer -= 1 / 120;
    }
    const speed = Math.hypot(run.p.vx, run.p.vz);
    score(run.data.zone, speed);
    if (run.p.on >= 0 && speed > 1) {
      walk += dt * speed;
      if (walk > 2.03) {
        sound("step");
        walk = 0;
      }
    }
  }
  if (mode === "lift") {
    transition += dt;
    if (transition > 1.85) {
      if (run.data.zone < 2) enterFlight();
      else arrive();
    }
  }
  if (mode === "flight") flightFrame(dt);
  if (flight) {
    renderer.render(flyScene, camera);
    requestAnimationFrame(frame);
    return;
  }
  const p = run.p;
  time += dt;
  updatePilot(time, dt);
  const title =
    mode === "home" ||
    mode === "confirm" ||
    (mode === "settings" && !profile.progress);
  if (run.data.complete) {
    camera.position.set(p.x - 6, p.y + 3.5, p.z + 8);
    aim.set(p.x - 10, p.y + 6, p.z - 8);
  } else if (title) {
    camera.position.set(-1.02 + Math.sin(time * 0.16) * 0.2, 2.13, 5.05);
    aim.set(-5.25, 2.08, -8);
  } else {
    const dist = 6.15,
      angle = mode === "lift" ? yaw + transition * 0.58 : yaw;
    camera.position.set(
      p.x - Math.sin(angle) * dist * Math.cos(pitch),
      p.y +
        2.12 +
        dist * Math.sin(pitch) +
        (mode === "lift" ? transition * transition * 3 : 0),
      p.z + Math.cos(angle) * dist * Math.cos(pitch),
    );
    camera.position.y = Math.max(camera.position.y, p.y + 0.55);
    aim.set(
      p.x + Math.sin(angle) * 2.5,
      p.y + 1.24 - Math.sin(pitch) * 2.5,
      p.z - Math.cos(angle) * 2.5,
    );
  }
  zoom += ((p.dash > 0 ? 9 : 0) - zoom) * (1 - Math.exp(-dt * 13));
  camera.fov = (title ? 55 : 66) + zoom;
  camera.updateProjectionMatrix();
  camera.lookAt(aim);
  camera.updateMatrixWorld();
  const dawn =
    run.data.zone === 2
      ? run.data.complete
        ? 1
        : mode === "lift"
          ? Math.min(1, transition / 1.75)
          : 0
      : 0;
  updateCity(time, camera, dawn);
  if (mode === "play" || mode === "lift") hud(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
load(fresh());
home();
requestAnimationFrame(frame);
if (DEBUG_GAME)
  window.session = {
    enterFlight,
    get run() {
      return run;
    },
    get mode() {
      return mode;
    },
    start,
    controls,
    arrive,
  };
