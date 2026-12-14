import * as T from "three";
import {
  V,
  Campaign,
  clamp,
  wrap,
  mirrorBanks,
  districts,
  sites,
  relics,
  chips,
  fresh,
  radius,
  angle,
  polar,
  TAU,
} from "./sim.js";
import { world } from "./visual.js";
import { score, audio, sound } from "./audio.js";
const $ = (id) => document.getElementById(id),
  canvas = $("view");
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(63, 1, 0.25, 2500);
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
let firstPerson = false,
  sim,
  mode = "title",
  yaw = 0,
  pitch = 0,
  nav = false,
  track = false,
  drag = false,
  t = 0,
  last = 0,
  acc = 0,
  notice = 0,
  shake = 0,
  bank = 0,
  firing = false,
  unavailable = false;
const key = "meridian.hollow.3";
let profile = {};
try {
  profile = JSON.parse(localStorage.getItem(key)) || {};
} catch {
  unavailable = true;
}
let assist = !!profile.assist,
  muted = !!profile.muted,
  quality = profile.quality || "Auto";
const visuals = world(scene);
const keys = new Set(),
  edges = new Set();
const active = () => mode === "game";
const seconds = (n) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n) % 60).padStart(2, "0");
function store() {
  Object.assign(profile, { muted, assist, quality });
  try {
    localStorage.setItem(key, JSON.stringify(profile));
  } catch {
    unavailable = true;
  }
}
function save() {
  if (sim && sim.mode !== "won") {
    profile.slot = sim.d;
    store();
  }
}
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(
    quality === "Low"
      ? 0.65
      : quality === "High"
        ? Math.min(2, devicePixelRatio)
        : Math.min(1.15, devicePixelRatio, 1600 / innerWidth),
  );
  renderer.setSize(innerWidth, innerHeight, false);
}
resize();
addEventListener("resize", resize);
function clear() {
  keys.clear();
  edges.clear();
  drag = false;
  firing = false;
  acc = 0;
  nav = false;
  track = false;
}
function button(label, onClick, desc) {
  const b = document.createElement("button");
  b.textContent = label;
  b.setAttribute("aria-label", label);
  b.onclick = onClick;
  if (desc) {
    const span = document.createElement("span");
    span.textContent = desc;
    b.append(span);
  }
  return b;
}
function show(state, sub, title, story, actions = [], items = []) {
  mode = state;
  clear();
  $("menu").hidden = false;
  $("hud").hidden = true;
  $("menu").className = mode === "title" ? "home" : "";
  $("menu").scrollTop = 0;
  $("over").textContent = sub;
  $("title").textContent = title;
  $("story").textContent = story;
  $("actions").replaceChildren(
    ...actions.map(([label, handler], i) => {
      const b = button(label, handler);
      if (!i) b.className = "primary";
      return b;
    }),
  );
  $("body").replaceChildren(...items);
}
function message(text, duration = 3) {
  notice = duration;
  $("notice").textContent = text;
}
function home() {
  sim = null;
  firstPerson = false;
  audio(false);
  const buttons = [];
  if (profile.slot)
    buttons.push(["Continue flight", () => begin(profile.slot)]);
  buttons.push(
    [
      "New campaign",
      () =>
        profile.slot
          ? show(
              "confirm",
              "Flight data",
              "Reset run?",
              "Starting over replaces this campaign. Your best time stays saved.",
              [
                ["Keep flight", home],
                ["Reset campaign", () => begin(fresh())],
              ],
            )
          : begin(fresh()),
    ],
    ["Pilot guide", () => settings(home)],
  );
  show(
    "title",
    "MERIDIAN    /    III",
    "HOLLOW SUN",
    "A city sealed inside a star engine. Three districts calling for help. One giant standing between you and daylight.",
    buttons,
  );
  if (profile.best)
    $("over").textContent =
      "Meridian   /   Best flight " + seconds(profile.best);
}
function begin(data) {
  sim = new Campaign(data, event);
  sim.assist = assist;
  yaw = data.checkpoint ? -angle(sim.p) : -0.88;
  pitch = data.checkpoint ? 0 : 0.17;
  if (data.chips.length < data.done.length) {
    upgrade();
    return;
  }
  play();
  save();
  message(
    unavailable
      ? "Local storage unavailable. Keep this window open."
      : "Tab opens the chart. Drag with the right mouse button to look around.",
    6,
  );
}
function play() {
  clear();
  mode = "game";
  last = performance.now();
  $("menu").hidden = true;
  $("hud").hidden = false;
  audio(!muted);
}
function settings(back) {
  show(
    "settings",
    "Pilot systems",
    "Flight manual",
    "WASD to fly. Space rises. X descends. Hold Shift to boost. Drag with the right mouse button or use the arrows to turn.\n\nTab opens the chart. R toggles cruise to your tracked objective. F links to a site or repairs the barge. C toggles tracking the closest threat.\n\nHold left mouse or J to pulse the nearest target in range. Q scans and stuns drones. E raises a barrier. Leave red waves by changing altitude. V switches to visor view. P or Esc pauses. M toggles audio. Assist reduces incoming damage.",
    [
      ["Back", back],
      [
        "Assist · " + (assist ? "On" : "Off"),
        () => {
          assist = !assist;
          if (sim) sim.assist = assist;
          store();
          settings(back);
        },
      ],
      [
        "Resolution · " + quality,
        () => {
          quality = { Auto: "Low", Low: "High", High: "Auto" }[quality];
          store();
          resize();
          settings(back);
        },
      ],
    ],
  );
}
function pause() {
  if (!active()) return;
  audio(false);
  save();
  paused();
}
function paused() {
  const d = sim.d;
  show(
    "pause",
    "Flight suspended",
    "Paused",
    seconds(d.time) +
      " flight time   /   " +
      d.kills +
      " disabled   /   " +
      d.downs +
      " recoveries\n" +
      (d.chips.map((i) => chips[i][0]).join("   ·   ") ||
        "No modules installed") +
      "\n\nSaving keeps districts, seals, mirror settings, recorders and boss phases. An unfinished escort restarts at the dock.",
    [
      ["Resume", play],
      ["Flight chart", () => chart(paused)],
      ["Pilot guide", () => settings(paused)],
      [
        "Return to last dock",
        () => {
          sim.reset();
          yaw = -angle(sim.p);
          pitch = 0;
          play();
        },
      ],
      [
        "Save and exit",
        () => {
          save();
          home();
        },
      ],
    ],
  );
}
function chart(back = play) {
  audio(false);
  const d = sim.d,
    items = [];
  const launch = (i) => {
    sim.select(i);
    play();
    nav = true;
  };
  for (const i of sim.available) {
    const b = button(
      districts[i].name +
        " · " +
        Math.ceil(sim.p.distanceTo(districts[i].at)) +
        " m",
      () => launch(i),
      districts[i].desc,
    );
    b.disabled = sim.mode !== "roam";
    items.push(b);
  }
  const missing = relics.filter((r) => !d.logs.includes(r.i));
  if (missing.length) {
    const r = missing.sort(
      (a, b) => sim.p.distanceTo(a.p) - sim.p.distanceTo(b.p),
    )[0];
    const b = button(
      "Recorder · " + Math.ceil(sim.p.distanceTo(r.p)) + " m",
      () => launch(4 + r.i),
      "Recover a lost voice. Find all five to unlock a second ending.",
    );
    b.disabled = sim.mode !== "roam";
    items.push(b);
  }
  const actions = [["Back", back]];
  if (d.logs.length)
    actions.push([
      "Read recordings",
      () =>
        show(
          "records",
          "Archive",
          "Lost voices",
          d.logs
            .map((i) => "0" + (i + 1) + "    " + relics[i].text)
            .join("\n\n"),
          [["Back", () => chart(back)]],
        ),
    ]);
  show(
    "chart",
    d.done.length + " / 3 districts   ·   " + d.logs.length + " / 5 recorders",
    "Flight chart",
    sim.mode === "roam"
      ? "Select a destination to engage cruise. Manual movement cancels it."
      : "Finish this operation or return to dock from Pause before changing destinations.",
    actions,
    items,
  );
}
function puzzle() {
  const row = document.createElement("div");
  row.className = "dials";
  sim.d.dials.forEach((n, i) => {
    const b = button("Mirror " + (i + 1), () => {
      sim.dial(i);
      if (mode === "puzzle") puzzle();
    });
    const symbol = document.createElement("b");
    symbol.textContent = "↑→↓←"[n];
    b.prepend(symbol);
    row.append(b);
  });
  show(
    "puzzle",
    "Mirror choir   /   Bank 0" + (sim.d.bank + 1) + " of 03",
    "Direct the light",
    "Point every mirror up. Each press turns a mirror and its right neighbor clockwise. The last wraps to the first. Each solved bank is saved.",
    [
      ["Disconnect", play],
      [
        "Reset mirrors",
        () => {
          sim.d.dials = [...mirrorBanks[sim.d.bank]];
          save();
          puzzle();
        },
      ],
    ],
    [row],
  );
}
function upgrade() {
  show(
    "upgrade",
    "District online   /   " + sim.d.done.length + " of 3",
    "Install module",
    "Choose one permanent flight upgrade.",
    [],
    chips.flatMap(([name, text], i) =>
      sim.d.chips.includes(i)
        ? []
        : [
            button(
              name,
              () => {
                sim.upgrade(i);
                play();
                message(
                  "Module online. Open Tab to choose your next destination.",
                  4,
                );
              },
              text,
            ),
          ],
    ),
  );
}
function finish() {
  const d = sim.d;
  const end = (kind) => {
    d.ending = kind;
    sim.endTime = 0;
    sound("gate");
    delete profile.slot;
    profile.best = Math.min(profile.best || Infinity, d.time);
    store();
    show(
      "end",
      kind === "choir" ? "Ending II   /   Communion" : "Ending I   /   Release",
      kind === "choir" ? "The city remembers" : "Open sky",
      (kind === "choir"
        ? "Five voices reawaken the Warden. It turns the mirrors outward, and a second city answers from beyond the storm."
        : "The Warden falls silent. Daylight washes through the vault for the first time in centuries.") +
        "\n\n" +
        seconds(d.time) +
        "   /   " +
        d.kills +
        " disabled   /   " +
        d.logs.length +
        " voices   /   " +
        d.downs +
        " recoveries",
      [
        ["Return to title", home],
        ["Fly again", () => begin(fresh())],
      ],
    );
  };
  show(
    "choice",
    "Crown link   /   Restored",
    "The last command",
    d.logs.length === 5
      ? "The flight recorders hold the Warden’s original memory. You can restore it or open the vault yourself."
      : "You hold the sunlight controls. Five flight recorders would have unlocked a second command.",
    [
      ["Open the vault", () => end("release")],
      ...(d.logs.length === 5
        ? [["Restore the Warden", () => end("choir")]]
        : []),
    ],
  );
}
function event(name, arg) {
  if (
    name === "fire" ||
    name === "hurt" ||
    name === "ward" ||
    name === "scan" ||
    name === "burst" ||
    name === "wave"
  )
    sound(name);
  if (name === "hurt") shake = 1;
  if (name === "burst") visuals.burst(arg);
  if (name === "reflect") {
    sound("gate");
    message("Reflected. Eye exposed for 5.8 seconds.", 2);
  }
  if (name === "miss")
    message("Raise the barrier when the countdown turns green.", 2.2);
  if (name === "repair") message("Barge repaired", 1);
  if (name === "puzzle") puzzle();
  if (name === "tune") {
    sound("jump");
    save();
  }
  if (name === "link") {
    sound("gate");
    nav = arg === 0;
    track = arg === 3 || arg === 2;
    if (arg === 3) {
      yaw = -angle(sim.p);
      pitch =
        Math.atan2(670 - sim.p.y, radius(sim.p) - 82) +
        (sim.phase === 0 ? 0.062 : 0);
      if (sim.phase === 0) camera.fov = 74;
    }
  }
  if (name === "link" && arg === 0) {
    const diff = sim.ship.clone().sub(sim.p);
    if (diff.length() > 10) yaw = Math.atan2(diff.x, -diff.z);
  }
  if (name === "pack")
    message("Interceptors inbound   /   Wave " + arg + " of 3", 2);
  if (name === "seal") {
    sound("echo");
    nav = track = false;
    save();
    message("Seal captured. R to cruise to the next field.");
  }
  if (name === "log") {
    sound("echo");
    if (sim.mode === "roam") nav = false;
    message(relics[arg].text, 6);
    save();
  }
  if (name === "upgrade") {
    sound("gate");
    save();
    upgrade();
  }
  if (name === "install") {
    sound("echo");
    save();
  }
  if (name === "phase") {
    sound("gate");
    save();
    message(
      [
        "Destroy the three gold locks",
        "Clear the summoned guard",
        "Reflect the gaze with E to expose the eye",
      ][arg],
      3.5,
    );
  }
  if (name === "won") {
    sound("gate");
    finish();
  }
  if (name === "down") {
    audio(false);
    save();
    show(
      "down",
      "Emergency recovery",
      "Link lost",
      sim.integrity <= 0
        ? "The barge lost power. Repair it with F during the next attempt."
        : "Your suit has been recovered. Completed operations, captured seals and Warden phases are intact.",
      [
        [
          "Redeploy",
          () => {
            yaw = -angle(sim.p);
            pitch = 0;
            play();
            nav = true;
          },
        ],
        [
          "Enable assist",
          () => {
            assist = true;
            sim.assist = true;
            store();
            play();
          },
        ],
      ],
    );
  }
}
$("sound").onclick = () => {
  muted = !muted;
  audio(!muted);
  store();
  soundText();
};
function soundText() {
  $("sound").textContent = "Audio · " + (muted ? "Off" : "On");
}
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $("full").textContent = "Use F11";
  }
};
document.onfullscreenchange = () =>
  ($("full").textContent = document.fullscreenElement
    ? "Windowed"
    : "Fullscreen");
addEventListener("keydown", (e) => {
  if (e.repeat) return;
  const k = e.code;
  if (k === "Escape" || k === "KeyP") {
    if (active()) pause();
    else if (mode === "pause") play();
    else if (["settings", "puzzle", "chart", "records"].includes(mode))
      $("actions").firstChild.click();
    return;
  }
  if (k === "Tab" && (active() || mode === "chart")) {
    e.preventDefault();
    if (active()) chart();
    else $("actions").firstChild.click();
    return;
  }
  if (!active() || e.ctrlKey || e.metaKey || e.altKey) return;
  e.preventDefault();
  if (k === "KeyR") {
    nav = !nav;
    track = false;
  }
  if (k === "KeyC") {
    track = !track;
    nav = false;
  }
  if (k === "KeyV") firstPerson = !firstPerson;
  if (k === "KeyM") $("sound").click();
  keys.add(k);
  edges.add(k);
});
addEventListener("keyup", (e) => keys.delete(e.code));
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onpointerdown = (e) => {
  if (!active()) return;
  canvas.setPointerCapture(e.pointerId);
  if (e.button === 0) firing = true;
  else drag = true;
};
canvas.onpointermove = (e) => {
  if (active() && drag) {
    yaw += e.movementX * 0.004;
    pitch = clamp(pitch - e.movementY * 0.004, -1.2, 1.2);
    nav = false;
    track = false;
  }
};
canvas.onpointerup = canvas.onpointercancel = () => {
  drag = firing = false;
};
addEventListener("blur", () => {
  clear();
  pause();
});
addEventListener("pagehide", () => {
  if (active()) save();
});
const keydown = (k) => Number(keys.has(k));
function update(dt) {
  const x = keydown("KeyD") - keydown("KeyA"),
    f = keydown("KeyW") - keydown("KeyS"),
    y = keydown("Space") - keydown("KeyX");
  const turn = keydown("ArrowRight") - keydown("ArrowLeft"),
    tilt = keydown("ArrowUp") - keydown("ArrowDown");
  if (turn || tilt) {
    nav = track = false;
    yaw += turn * dt * 2.31;
    pitch = clamp(pitch + tilt * dt * 1.65, -1.2, 1.2);
  }
  if (x || y || f) nav = false;
  const guide = sim.guide().clone().sub(sim.p);
  const v = nav
    ? guide.clone().multiplyScalar(0.064).clampLength(0, 1)
    : new V(
        x * Math.cos(yaw) + f * Math.sin(yaw),
        y,
        x * Math.sin(yaw) - f * Math.cos(yaw),
      );
  if (nav || track) {
    const a =
      track && sim.target
        ? sim.target.p.clone().sub(sim.p)
        : track || sim.mode === "escort"
          ? sim.objective.clone().sub(sim.p)
          : guide;
    // Frame the whole crown rather than chasing each individual lock.
    const crown = track && sim.mode === "boss" && sim.phase === 0;
    if (crown) a.copy(sim.eye).sub(sim.p);
    if (a.length() > 5) {
      yaw += wrap(Math.atan2(a.x, -a.z) - yaw) * (1 - Math.exp(-dt * 5));
      pitch +=
        (clamp(Math.asin(a.y / a.length()) + (crown ? 0.062 : 0), -0.94, 0.94) -
          pitch) *
        (1 - Math.exp(-dt * 5));
    }
  }
  if (nav && guide.length() < 7 && sim.mode !== "escort") {
    nav = false;
    pitch = 0;
    if (sim.mode === "boss" || sim.mode === "forge") track = true;
  }
  bank += (x - bank) * dt * 5;
  sim.step(dt, {
    ...v,
    boost: keys.has("ShiftLeft") || keys.has("ShiftRight"),
    fire: firing || keys.has("KeyJ"),
    barrier: edges.has("KeyE"),
    scan: edges.has("KeyQ"),
    use: edges.has("KeyF"),
  });
  edges.clear();
}
let pins = [],
  used = 0;
function pin(point, label, kind = "", focus = false) {
  const v = point.clone().project(camera);
  const outside =
    v.z > 1 || v.z < 0 || Math.abs(v.x) > 0.85 || Math.abs(v.y) > 0.72;
  if (outside && !focus) return;
  let p = pins[used++];
  if (!p) {
    p = document.createElement("div");
    p.innerHTML = "<b></b><span></span>";
    $("markers").append(p);
    pins.push(p);
  }
  p.hidden = false;
  p.className = "pin " + kind;
  let x = v.x,
    y = -v.y;
  if (outside) {
    const rel = point.clone().sub(sim.p);
    x = rel.x * Math.cos(yaw) + rel.z * Math.sin(yaw);
    y = -rel.y;
    if (Math.abs(x) + Math.abs(y) < 0.25) x = 1;
    const scale = Math.max(Math.abs(x) / 0.77, Math.abs(y) / 0.62);
    x /= scale;
    y /= scale;
  }
  if (
    Math.abs(x) < 0.16 &&
    y > 0.02 &&
    y < 0.54 &&
    point.distanceTo(sim.p) < 34
  )
    y = -0.18;
  p.style.left = (x + 1) * 50 + "%";
  p.style.top = (y + 1) * 50 + "%";
  p.firstChild.textContent = outside ? "➤" : kind === "foe" ? "◎" : "◇";
  p.firstChild.style.transform = outside
    ? "rotate(" + Math.atan2(y, x) + "rad)"
    : "";
  p.lastChild.textContent = label;
  p.lastChild.hidden = !label;
}
const ctx = $("map").getContext("2d");
function radar() {
  ctx.clearRect(0, 0, 240, 240);
  ctx.save();
  ctx.translate(120, 120);
  function dot(p, c, size) {
    const a = p.x * 0.256,
      b = p.z * 0.256;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(a, b, size, 0, TAU);
    ctx.fill();
  }
  const o = new V();
  dot(o, "#041423c9", 115);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#b1ffef88";
  ctx.stroke();
  dot(o, "#496779", 31);
  dot(o, "#0c1721", 25);
  ctx.rotate(-yaw);
  for (const i of sim.available) dot(districts[i].at, "#89e2f2", 5);
  for (const r of relics)
    if (!sim.d.logs.includes(r.i)) dot(r.p, "#f5cc92", 2.5);
  dot(sim.objective, "#ffab36", 8);
  for (const u of sim.units) dot(u.p, "#ff495e", 4);
  const x = sim.p.x * 0.256,
    z = sim.p.z * 0.256;
  ctx.translate(x, z);
  ctx.rotate(yaw);
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(9, 10);
  ctx.lineTo(0, 6);
  ctx.lineTo(-9, 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
function hud(dt) {
  used = 0;
  const s = sim,
    d = s.d,
    boss = s.mode === "boss",
    obj = s.objective,
    dist = Math.round(s.p.distanceTo(obj)),
    i = s.selected;
  let task = i < 4 ? districts[i].name : "Flight recorder",
    desc = "R  ·  Cruise to beacon",
    prompt = "",
    alert = "";
  if (s.mode === "roam") {
    if (s.near >= 0) {
      prompt = "F   /   Link to " + districts[s.near].name;
      desc = "Beacon within range";
    } else if (nav) desc = "Cruise active   /   WASD to disengage";
    else if (i === 3) desc = "The three keys are online. Enter the crown.";
  }
  if (s.mode === "escort") {
    task = "Escort the barge";
    desc =
      "Transit " +
      Math.floor(s.tow * 100) +
      "%   /   Hull " +
      Math.ceil(s.integrity) +
      "%";
    prompt =
      dist > 103
        ? "Return to barge   /   R"
        : s.integrity < 96 && dist < 65
          ? "F   /   Repair · 25 boost"
          : s.tow === 1
            ? "Clear remaining drones"
            : "Stay within 103 m";
  }
  if (s.mode === "forge") {
    task = "Capture seal " + (s.seal + 1);
    desc =
      "Link " +
      Math.floor(s.charge * 100) +
      "%   /   " +
      s.units.length +
      " guards";
    prompt =
      dist < 38 ? "Hold position   /   J to pulse" : "R   /   Cruise to seal";
  }
  $("enemy").hidden = !boss;
  if (boss) {
    task = ["Break the locks", "Purge the guard", "Overload the eye"][s.phase];
    $("stage").textContent = "Phase 0" + (s.phase + 1);
    let life =
      s.phase === 1
        ? s.units.length / 6
        : s.locks.reduce((n, l) => n + l.hp, 0) / (s.phase === 0 ? 396 : 600);
    $("life").style.width = clamp(life * 100, 0, 100) + "%";
    desc =
      s.phase === 0
        ? "Match the locks’ altitude, then hold J."
        : "C  ·  Track    /    E  ·  Barrier";
    if (!s.target) prompt = "Close to " + s.range + " m   /   R to cruise";
    if (s.wave < 1.7 || s.rings.some((r) => !r.used && r.r < radius(s.p)))
      alert =
        s.ward > 0 || Math.abs(s.p.y - 670) > 40
          ? "Shock front   /   Clear"
          : "Shock front   /   Rise above 710 m or use E";
  }
  if (boss && s.needed && !s.target && Math.abs(s.p.y - s.needed.p.y) > 39)
    prompt =
      "Match lock altitude  /  " + Math.round(s.needed.p.y) + " m   ·   R";
  if (boss && s.phase === 2) {
    if (s.open > 0) prompt = "Eye exposed   /   J · " + s.open.toFixed(1) + "s";
    else if (s.focus < 2.7) {
      alert =
        s.focus < 1.7
          ? s.guard > 0 && s.guard > s.focus
            ? "Barrier recharging"
            : "E   /   Barrier now"
          : "Prepare barrier";
      prompt = "Gaze impact in " + s.focus.toFixed(1) + "s";
    } else prompt = "Reflect the gaze with E  /  " + Math.ceil(s.focus) + "s";
  }
  if (boss && s.phase === 2 && s.open > 0 && s.p.distanceTo(s.eye) > s.range)
    prompt = "Eye beyond range   /   R to close";
  if (s.mode === "escort" && s.integrity < 96 && s.fuel < 25 && dist < 65)
    prompt = "Repair requires 25 boost";
  if (boss && s.focus < 1.7 && s.phase === 2 && s.ward > s.focus)
    alert = "Barrier ready   /   Reflecting";
  const ready = alert.includes("ready");
  if (boss && s.phase === 2 && s.focus < 2.7) {
    alert += "  ·  " + s.focus.toFixed(1) + "s";
    prompt = "";
  }
  $("alert").style.color = ready || alert.includes("now") ? "var(--blue)" : "";
  if (
    radius(s.p) < 189.1 ||
    radius(s.p) > 398.9 ||
    s.p.y <= 55 ||
    s.p.y >= 794
  ) {
    if (!prompt) prompt = "Flight boundary  /  Turn toward the channel";
  }
  $("reticle").hidden = !firstPerson;
  $("reticle").classList.toggle("shield", s.ward > 0);
  if (!boss || (!s.target && s.phase === 1))
    pin(
      obj,
      dist +
        " m  " +
        (obj.y - s.p.y > 14 ? "↑" : obj.y - s.p.y < -14 ? "↓" : ""),
      "",
      true,
    );
  if (s.ping > 0) {
    for (const r of relics)
      if (!d.logs.includes(r.i) && i !== 4 + r.i) pin(r.p, "Echo");
    for (const j of s.available)
      if (j !== i) pin(districts[j].at, districts[j].name, "friend");
  }
  for (const u of [...s.units, ...s.locks]) {
    if (u.id === 1100 && s.open <= 0) continue;
    const selected = s.target === u;
    pin(
      u.p,
      selected
        ? "J  ·  " + Math.ceil(u.hp) + " HP"
        : u.id >= 1000
          ? "LOCK"
          : "",
      "foe",
      selected || (!s.target && (u === s.needed || u.id === 1100)),
    );
  }
  while (used < pins.length) pins[used++].hidden = true;
  $("task").textContent = task;
  $("desc").textContent = desc;
  $("prompt").textContent = prompt;
  $("alert").textContent = alert;
  $("zone").textContent =
    d.done.length + " / 3 online   ·   " + d.logs.length + " / 5 voices";
  $("alt").textContent = Math.round(s.p.y) + " m   /   " + seconds(d.time);
  $("hval").textContent = Math.ceil(s.hp) + " / " + s.maxHP;
  $("hp").style.width = (s.hp / s.maxHP) * 100 + "%";
  $("fuel").style.width = s.fuel + "%";
  $("fuel").style.background = s.exhausted ? "var(--red)" : "";
  $("tools").textContent =
    "Q   " +
    (s.scan > 0 ? Math.ceil(s.scan) + "s" : "Scan") +
    "    E   " +
    (s.ward > 0
      ? "Shielded"
      : s.guard > 0
        ? Math.ceil(s.guard) + "s"
        : "Barrier") +
    "    " +
    (track ? "Tracking" : nav ? "Cruise" : "Manual");
  const context = s.mode === "roam" ? "flight" : "action";
  if ($("tip").dataset.context !== context) {
    $("tip").dataset.context = context;
    const tips =
      context === "flight"
        ? [
            ["WASD", "Fly"],
            ["Space", "Up"],
            ["X", "Down"],
            ["Shift", "Boost"],
            ["R", "Cruise"],
            ["Tab", "Chart"],
            ["V", "View"],
            ["P", "Pause"],
          ]
        : [
            ["J", "Pulse"],
            ["E", "Barrier"],
            ["Q", "Scan"],
            ["C", "Track"],
            ["R", "Cruise"],
            ["P", "Pause"],
          ];
    $("tip").replaceChildren(
      ...tips.map(([key, label]) => {
        const item = document.createElement("span"),
          cap = document.createElement("kbd");
        cap.textContent = key;
        item.append(cap, label);
        return item;
      }),
    );
  }
  // The urgent cue owns the center lane until the danger passes.
  $("notice").hidden = !!alert || (boss && s.phase === 0 && !!s.locks.length);
  notice -= dt;
  if (notice <= 0) $("notice").textContent = "";
  shake = Math.max(0, shake - dt * 3);
  $("damage").style.opacity = shake;
  radar();
}
const demo = new Campaign();
demo.p.set(0, 668, 348);
function frame(now) {
  const dt = Math.min(0.083, Math.max(0, (now - last) * 0.001));
  last = now;
  if (active()) {
    acc += dt;
    while (active() && acc >= 1 / 90) {
      acc -= 1 / 90;
      update(1 / 90);
    }
    score(
      sim.mode === "boss" ? 2 : sim.mode === "roam" ? 0 : 1,
      sim.v.length() * 0.17,
    );
  }
  const s = sim || demo;
  if (active() || !sim || mode === "end") t += dt;
  if (mode === "end") {
    s.endTime += dt;
    score(0, 1);
  }
  if (!sim || mode === "end" || mode === "choice") {
    if (sim) {
      const ang = angle(s.p),
        orbit = ang + 0.12 * Math.sin((s.endTime || 0) * 0.5);
      camera.position.copy(
        polar(342, 683 + Math.min(26, (s.endTime || 0) * 6), orbit),
      );
      camera.lookAt(polar(88, 663, ang - 0.96));
      camera.fov = 55;
    } else {
      camera.position.set(-1.25 + Math.sin(t * 0.24) * 0.25, 672.6, 363.8);
      camera.lookAt(-12, 673.4, 329);
      camera.fov = 54;
    }
  } else {
    const dir = new V(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      -Math.cos(yaw) * Math.cos(pitch),
    );
    camera.position
      .copy(s.p)
      .addScaledVector(dir, firstPerson ? 1 : -13)
      .add(new V(0, firstPerson ? 0.6 : 3.95, 0));
    camera.lookAt(
      s.p
        .clone()
        .addScaledVector(dir, 44)
        .add(new V(0, firstPerson ? 0.6 : 3.7, 0)),
    );
    camera.fov +=
      ((s.boost ? 79 : s.mode === "boss" && s.phase === 0 ? 74 : 65) -
        camera.fov) *
      (1 - Math.exp(-dt * 7));
  }
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  visuals.render(s, t, sim ? yaw : 0, dt, sim ? bank : 0, !!sim && firstPerson);
  if (active()) hud(dt);
  else $("damage").style.opacity = 0;
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
home();
soundText();
requestAnimationFrame(frame);
if (DEBUG_GAME)
  window.testFlight = {
    begin,
    get sim() {
      return sim;
    },
    get mode() {
      return mode;
    },
    play,
  };
