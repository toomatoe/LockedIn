"use strict";
const $ = (id) => document.getElementById(id);
const { day, clock, elapsed, safe, music, calendar } = Core;
const ext = !!globalThis.chrome?.runtime?.id;
const dialog = document.querySelector("dialog");
const paths = {
  home: "M3 10l9-7 9 7v11h-7v-7h-4v7H3Z",
  calendar: "M3 5h18v16H3ZM3 10h18M8 3v4m8-4v4",
  book: "M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15",
  chart: "M5 20v-7m7 7V4m7 16V9",
  music:
    "M9 17V5l12-2v12M9 9l12-2M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0",
  panel: "M3 4h18v16H3ZM15 4v16",
  folder: "M2 5h8l2 3h10v12H2Z",
  down: "M6 9l6 6 6-6",
  close: "M6 6l12 12M6 18L18 6",
  expand: "M14 4h6v6M20 4l-7 7M4 14v6h6M4 20l7-7",
  sliders:
    "M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  reset: "M3 11a9 9 0 1 1 2 7M3 5v6h6",
  check: "M4 12l5 5L20 6",
  plus: "M5 12h14M12 5v14",
  link: "M10 7l3-3a5 5 0 0 1 7 7l-3 3M7 10l-3 3a5 5 0 0 0 7 7l3-3M8 16l8-8",
  edit: "M12 4H4v16h16v-8M9 15l1-4L19 2l3 3-9 9Z",
  mountain: "M2 19L10 5l8 14ZM14 12l3-5 6 12h-5",
  play: "M6 3l14 9-14 9Z",
  pause: "M7 4v16M17 4v16",
};
function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML =
    '<path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="' +
    (name === "pause" ? 4 : 1.8) +
    '" fill="' +
    (name === "play" ? "currentColor" : "none") +
    '" d="' +
    paths[name] +
    '"/>';
  return svg;
}
document.querySelectorAll("[data-icon]").forEach((el) => {
  el.prepend(icon(el.dataset.icon));
  if (el.title) el.setAttribute("aria-label", el.title);
});
function node(tag, text, cls) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
function button(label, fn, cls) {
  const el = node("button", label, cls);
  el.type = "button";
  el.onclick = fn;
  return el;
}
function field(label, value = "", type = "text") {
  const el = node(type === "textarea" ? "textarea" : "input");
  if (type !== "textarea") el.type = type;
  el.value = value;
  el.placeholder = label;
  el.setAttribute("aria-label", label);
  return el;
}
function row(...children) {
  const el = node("div", "", "row");
  el.append(...children);
  return el;
}
function form(label, fields, fn) {
  const el = node("form");
  const submit = node("button", label, "accent");
  el.append(...fields, submit);
  el.onsubmit = (e) => {
    e.preventDefault();
    fn(...fields.map((f) => f.value.trim()));
  };
  return el;
}
function modal(title, ...parts) {
  $("toast").hidden = true;
  $("headline").textContent = title;
  $("content").replaceChildren(...parts);
  if (!dialog.open) dialog.showModal();
}
$("close").onclick = () => dialog.close();
let delay;
function toast(msg) {
  const el = $("toast");
  (dialog.open ? dialog : document.body).append(el);
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(delay);
  delay = setTimeout(() => (el.hidden = true), 3000);
}
const fresh = (name, links = []) => ({
  name,
  links,
  goal: "",
  notes: "",
  tasks: [],
  journal: {},
});
const idle = (min = 25, rest = false) => ({
  start: null,
  bank: 0,
  limit: min * 60000,
  rest,
  active: false,
});
const initial = {
  projects: [
    fresh("Study", [
      { title: "Blackboard", url: "https://blackboard.louisville.edu/" },
      { title: "Google Drive", url: "https://drive.google.com/" },
      { title: "GitHub", url: "https://github.com/" },
    ]),
    fresh("Personal projects", [
      { title: "GitHub", url: "https://github.com/" },
    ]),
  ],
  music: "playlist/37i9dQZF1DWZeKCadgRdKQ",
  current: 0,
  history: [],
  timer: idle(),
  minutes: 25,
  avatar: "Fox",
  dim: 12,
};
const read = () =>
  JSON.parse(localStorage.getItem("fernside") || "null") || initial;
let state = read();
const project = () => state.projects[state.current];
function save() {
  try {
    localStorage.setItem("fernside", JSON.stringify(state));
  } catch {
    toast("Storage full. Export your work from Profile.");
    return false;
  }
  return true;
}
function commit() {
  save();
  render();
}
function openUrl(url) {
  if (!safe(url)) return;
  if (!ext) return window.open(url, "_blank", "noopener,noreferrer");
  if (
    !document.body.classList.contains("panel") &&
    currentWindow !== undefined
  ) {
    chrome.sidePanel
      .open({ windowId: currentWindow })
      .catch(() => toast("Click the fox to open the panel."));
  }
  chrome.runtime.sendMessage({ url });
}
function sources() {
  const links = $("links");
  links.replaceChildren();
  for (const link of project().links) {
    const go = button("", () => openUrl(link.url), "source");
    const mark = node("i", link.title[0]?.toUpperCase() || "•", "mark");
    go.append(mark, node("span", link.title), node("small", "↗︎"));
    go.title = link.url;
    const edit = button("⋯", () => sourceEditor(link));
    edit.title = "Edit " + link.title;
    links.append(row(go, edit));
  }
  if (!links.children.length)
    links.append(button("+ Add your first source", () => sourceEditor()));
}
function sourceEditor(link) {
  const title = field("Name (optional)", link?.title);
  const address = field("https://…", link?.url, "url");
  address.required = true;
  const submit = form("Save source", [title, address], (name, url) => {
    if (!safe(url))
      return toast("Use an HTTP or HTTPS link without credentials.");
    const data = { title: name || new URL(url).hostname, url: safe(url) };
    if (link) Object.assign(link, data);
    else project().links.push(data);
    commit();
    dialog.close();
  });
  modal(link ? "Edit source" : "Add source", submit);
  if (link)
    $("content").append(
      button("Remove source", () => {
        project().links = project().links.filter((l) => l !== link);
        commit();
        dialog.close();
      }),
    );
  else if (ext)
    $("content").append(
      node(
        "p",
        "You can also right-click a page, link or selection and choose Save to LockedIn.",
      ),
    );
}
$("add").onclick = () => sourceEditor();
function workspaces() {
  function select(i) {
    if (state.timer.active)
      return toast("Finish or reset your session before changing desks.");
    state.current = i;
    commit();
    dialog.close();
  }
  const input = field("New workspace name");
  input.maxLength = 40;
  input.required = true;
  modal(
    "Workspaces",
    ...state.projects.map((p, i) =>
      button(p.name + (i === state.current ? "  ✓" : ""), () => select(i)),
    ),
    form("Create", [input], (name) => {
      if (!name || state.projects.some((p) => p.name === name))
        return toast("Choose a unique name.");
      if (state.timer.active) return toast("Finish the current session first.");
      state.projects.push(fresh(name));
      select(state.projects.length - 1);
    }),
  );
}
$("workspace").onclick = workspaces;
$("notes").oninput = (e) => {
  project().notes = e.target.value;
  save();
};
$("goal").oninput = (e) => {
  project().goal = e.target.value;
  save();
};
$("write").onclick = () => {
  const area = field("Notes", project().notes, "textarea");
  area.rows = 13;
  area.oninput = (e) => {
    $("notes").value = e.target.value;
    $("notes").oninput(e);
  };
  modal("Scratchpad", area, node("small", "Saved on this device as you type."));
  area.focus();
};
const modes = [...document.querySelectorAll("[data-min]")];
function setMode(min, rest = false) {
  if (!rest) state.minutes = min;
  state.timer = idle(min, rest);
  commit();
}
for (const mode of modes)
  mode.onclick = () => {
    if (mode.dataset.min !== "custom") return setMode(+mode.dataset.min);
    const minutes = field("Minutes", state.minutes || 30, "number");
    minutes.min = 1;
    minutes.max = 240;
    minutes.required = true;
    modal(
      "Session length",
      form("Set timer", [minutes], (n) => {
        setMode(+n);
        dialog.close();
      }),
    );
  };
function schedule() {
  if (!ext) return;
  const t = state.timer;
  chrome.action.setBadgeText({ text: "" });
  if (t.limit && t.start !== null)
    chrome.alarms.create("bell", { when: t.start + t.limit - t.bank });
  else chrome.alarms.clear("bell");
}
let audio,
  previousDone = false;
function chime() {
  if (!audio || audio.state !== "running") return;
  const osc = audio.createOscillator(),
    gain = audio.createGain();
  osc.frequency.value = 660;
  gain.gain.setValueAtTime(0.07, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 1.25);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 1.3);
}
function tick() {
  const t = state.timer;
  const spent = elapsed(t);
  const done = t.limit > 0 && spent >= t.limit;
  if (done && !previousDone) chime();
  previousDone = done;
  const text = clock(
    t.limit ? t.limit - spent : Math.floor(spent / 1000) * 1000,
  );
  $("time").textContent = text;
  document.title = (t.active ? text + " · " : "") + "LockedIn";
  const label = done
    ? t.rest
      ? "Back to work"
      : "Reflect"
    : t.start !== null
      ? "Pause"
      : t.active
        ? "Resume"
        : t.rest
          ? "Start break"
          : "Start focus";
  if ($("start").textContent !== label)
    $("start").replaceChildren(
      icon(label === "Pause" ? "pause" : "play"),
      label,
    );
  $("status").textContent = done
    ? t.rest
      ? "Break complete"
      : "Time’s up. Save your progress."
    : t.rest
      ? "5 minute break"
      : t.active && t.start === null
        ? "Paused"
        : "";
}
setInterval(tick, 500);
function pause() {
  const t = state.timer;
  t.bank = elapsed(t);
  t.start = null;
  schedule();
  commit();
}
$("start").onclick = () => {
  const t = state.timer;
  if (t.limit && elapsed(t) >= t.limit) return finish();
  if (t.start !== null) return pause();
  if (window.AudioContext) {
    audio ??= new AudioContext();
    audio.resume();
  }
  t.start = Date.now();
  t.active = true;
  schedule();
  commit();
};
$("reset").onclick = () => {
  function clear() {
    setMode(state.minutes);
    schedule();
    dialog.close();
  }
  if (state.timer.active)
    modal(
      "Discard this session?",
      node("p", "Your notes and tasks will stay."),
      button("Discard time", clear, "accent"),
    );
  else clear();
};
function finish() {
  const t = state.timer;
  if (t.rest) {
    setMode(state.minutes);
    schedule();
    return;
  }
  if (!t.active) return toast("Start a session first.");
  pause();
  const reflection = field(
    "What did you figure out?",
    t.reflection || "",
    "textarea",
  );
  reflection.oninput = () => {
    t.reflection = reflection.value;
    save();
  };
  const next = field("Next time, start with…");
  next.maxLength = 125;
  next.value = t.next || "";
  next.oninput = () => {
    t.next = next.value;
    save();
  };
  function record(rest) {
    if (state.timer !== t) return dialog.close();
    const p = project();
    state.history.push({
      day: day(),
      project: p.name,
      goal: p.goal,
      ms: t.bank,
      reflection: reflection.value,
      next: next.value,
    });
    p.goal = next.value;
    setMode(rest ? 5 : state.minutes, rest);
    dialog.close();
    if (rest) $("start").click();
  }
  modal(
    "Wrap up · " + clock(t.bank),
    node("p", project().goal || project().name),
    reflection,
    next,
    button("Save session", () => record(false), "accent"),
    button("Save and take 5 minutes", () => record(true)),
  );
}
$("finish").onclick = finish;
function monthView(p, selected, month) {
  const base = new Date(month + "-01T12:00");
  const wrap = node("section");
  const grid = node("div", "", "month");
  const year = base.getFullYear(),
    m = base.getMonth();
  const go = (delta) =>
    planner("", day(new Date(year, m + delta, 1)).slice(0, 7));
  const prev = button("‹", () => go(-1)),
    next = button("›", () => go(1));
  prev.setAttribute("aria-label", "Previous month");
  next.setAttribute("aria-label", "Next month");
  wrap.append(
    row(
      prev,
      node(
        "strong",
        base.toLocaleDateString(undefined, { month: "long", year: "numeric" }),
      ),
      next,
    ),
    grid,
  );
  for (const name of ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"])
    grid.append(node("small", name));
  const pending = new Set(p.tasks.filter((t) => !t.done).map((t) => t.due));
  for (let i = 0; i < (base.getDay() + 6) % 7; i++) grid.append(node("span"));
  for (let i = 1; i <= new Date(year, m + 1, 0).getDate(); i++) {
    const d = day(new Date(year, m, i));
    const cell = button(String(i), () =>
      planner(d === selected ? "" : d, month),
    );
    cell.dataset.date = d;
    cell.setAttribute("aria-label", d + (pending.has(d) ? ", tasks due" : ""));
    cell.setAttribute("aria-pressed", String(selected === d));
    if (pending.has(d)) cell.classList.add("due");
    if (d === day()) cell.classList.add("now");
    grid.append(cell);
  }
  return wrap;
}
function planner(selected = "", month = day().slice(0, 7)) {
  const p = project();
  const title = field("Task or deadline");
  title.required = true;
  const date = field("Due date", selected || day(), "date");
  date.required = true;
  const file = field("Import calendar", "", "file");
  file.accept = ".ics,text/calendar";
  file.onchange = async () => {
    if (!file.files[0]) return;
    const items = calendar(await file.files[0].text());
    let count = 0;
    for (const item of items) {
      if (p.tasks.some((t) => t.title === item.title && t.due === item.due))
        continue;
      p.tasks.push(item);
      count++;
    }
    commit();
    planner();
    toast(count + " new calendar items added.");
  };
  modal(
    "Planner · " + p.name,
    monthView(p, selected, month),
    form("Add task", [title, date], (title, due) => {
      if (!title) return;
      p.tasks.push({ title, due, done: false });
      commit();
      planner(selected ? due : "", due.slice(0, 7));
    }),
  );
  if (selected)
    $("content").append(
      row(
        node("strong", selected),
        button("All dates", () => planner()),
      ),
    );
  const sorted = p.tasks
    .filter((t) => !selected || t.due === selected)
    .sort((a, b) => a.done - b.done || a.due.localeCompare(b.due));
  for (const task of sorted) {
    const check = field(task.title, "", "checkbox");
    check.checked = task.done;
    check.onchange = () => {
      task.done = check.checked;
      commit();
      planner(selected, month);
    };
    const desc = node("span", task.title);
    if (task.done) desc.style.textDecoration = "line-through";
    desc.append(
      node("br"),
      node(
        "small",
        task.due === day() ? "Today" : task.due,
        task.due < day() && !task.done ? "accentText" : "",
      ),
    );
    const focus = button("Focus", () => {
      if (state.timer.active)
        return toast("Finish your current session first.");
      p.goal = task.title;
      commit();
      dialog.close();
    });
    const del = button("×", () => {
      p.tasks = p.tasks.filter((t) => t !== task);
      commit();
      planner(selected, month);
    });
    del.title = "Delete task";
    $("content").append(row(check, desc, focus, del));
  }
  $("content").append(
    node(
      "small",
      "Import a Blackboard or other .ics calendar file. One-time snapshot, first date only for repeating events.",
    ),
    file,
  );
}
$("planner").onclick = () => planner();
function journal(date = day()) {
  const p = project();
  const picker = field("Entry date", date, "date");
  picker.onchange = () => journal(picker.value || day());
  const entry = field(
    "What’s on your mind?",
    p.journal[date] || "",
    "textarea",
  );
  entry.rows = 6;
  entry.oninput = () => {
    p.journal[date] = entry.value;
    save();
  };
  modal(
    "Journal · " + p.name,
    picker,
    entry,
    node("small", "Saved locally as you type."),
  );
  for (const h of state.history
    .filter((h) => h.day === date && h.project === p.name)
    .reverse()) {
    $("content").append(
      node("strong", clock(h.ms) + " · " + (h.goal || h.project)),
      node("p", h.reflection + (h.next ? "\nNext time · " + h.next : "")),
    );
  }
}
$("journal").onclick = () => journal();
function summary(date) {
  const sessions = state.history.filter((s) => s.day === date);
  const ms = sessions.reduce((sum, h) => sum + h.ms, 0);
  return (
    (ms && ms < 60000 ? "<1" : Math.floor(ms / 60000)) +
    " min · " +
    sessions.length +
    " session" +
    (sessions.length === 1 ? "" : "s")
  );
}
function stats() {
  modal(
    "Last seven days",
    node("small", "Saved focus sessions across all workspaces"),
  );
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    $("content").append(
      row(
        node(
          "span",
          i
            ? d.toLocaleDateString(undefined, {
                weekday: "short",
                month: "short",
                day: "numeric",
              })
            : "Today",
        ),
        node("strong", summary(day(d))),
      ),
    );
  }
}
$("today").onclick = $("stats").onclick = stats;
function importBackup() {
  if (state.timer.active)
    return toast("Finish or reset your current timer before importing.");
  const input = field("Select a backup", "", "file");
  input.accept = ".json,application/json";
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    try {
      if (file.size > 12 * 1024 * 1024) throw Error();
      const backup = Core.restore(await file.text());
      if (!input.isConnected || !dialog.open) return;
      modal(
        "Restore this backup?",
        node(
          "p",
          backup.projects.length +
            " workspaces · " +
            backup.history.length +
            " saved sessions",
        ),
        node(
          "p",
          "This will replace your local workspaces, journal and settings. Unfinished timers won’t be restored.",
        ),
        button("Cancel", profile),
        button(
          "Replace local data",
          () => {
            const previous = state;
            state = { ...backup, timer: idle(backup.minutes) };
            if (!save()) {
              state = previous;
              return;
            }
            $("embed").replaceChildren();
            $("player").hidden = true;
            schedule();
            render();
            dialog.close();
            toast("Backup restored.");
          },
          "accent",
        ),
      );
    } catch {
      input.value = "";
      toast("Choose a valid LockedIn or Fernside JSON export.");
    }
  };
  modal(
    "Restore backup",
    node(
      "p",
      "Select a LockedIn or Fernside export from this device. You can review it before replacing local data.",
    ),
    input,
  );
}
function profile() {
  const dim = field("Dim landscape", state.dim, "range");
  dim.min = 0;
  dim.max = 100;
  dim.value = state.dim;
  dim.oninput = () => {
    state.dim = +dim.value;
    applyDim();
    save();
  };
  const avatars = ["Fox", "🐼", "🐱", "🐸"].map((name) =>
    button(name, () => {
      state.avatar = name;
      commit();
      dialog.close();
    }),
  );
  modal(
    "Your space",
    row(...avatars),
    node("label", "Dim landscape"),
    dim,
    node(
      "p",
      "Your notes, sources and sessions stay in this browser profile. Export a copy before uninstalling.",
    ),
    button("Export data (.json)", () => {
      const link = node("a");
      link.download = "LockedIn-" + day() + ".json";
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(state, null, 2)], {
          type: "application/json",
        }),
      );
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }),
    button("Restore backup", importBackup),
  );
}
function applyDim() {
  document.documentElement.style.setProperty("--dim", state.dim / 100);
}
$("profile").onclick = $("scene").onclick = profile;
$("home").onclick = () => {
  $("player").hidden = true;
  $("goal").focus();
};
$("sound").onclick = () => {
  $("player").hidden = !$("player").hidden;
  if (!$("player").hidden && !$("embed").children.length && state.music)
    loadMusic(state.music);
};
$("hide").onclick = () => {
  $("player").hidden = true;
};
function loadMusic(path) {
  if (!path || music("https://open.spotify.com/" + path) !== path) return;
  const frame = node("iframe");
  frame.src = "https://open.spotify.com/embed/" + path;
  frame.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
  frame.title = "Spotify";
  $("embed").replaceChildren(frame);
}
$("spotify").onsubmit = (e) => {
  e.preventDefault();
  const input = e.target.querySelector("input");
  const path = music(input.value);
  if (!path)
    return toast(
      "Paste an open.spotify.com track, playlist, album, show or episode URL.",
    );
  state.music = path;
  save();
  loadMusic(path);
  input.value = "";
};
$("web").onclick = () =>
  openUrl("https://open.spotify.com/" + (state.music || ""));
let rain;
$("noise").onclick = () => {
  if (rain) {
    rain.close();
    rain = null;
    $("noise").textContent = "Play rain";
    return;
  }
  rain = new AudioContext();
  const buffer = rain.createBuffer(1, rain.sampleRate * 8, rain.sampleRate);
  const samples = buffer.getChannelData(0);
  let level = 0;
  for (let i = 0; i < samples.length; i++) {
    const n = Math.random() - 0.5;
    level = level * 0.976 + n * 0.035;
    samples[i] = level + n * 0.022;
  }
  const source = rain.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.connect(rain.destination);
  source.start();
  $("noise").textContent = "Stop rain";
};
function render() {
  const p = project();
  $("project").textContent = p.name;
  $("goal").value = p.goal;
  $("notes").value = p.notes;
  $("today").replaceChildren(icon("chart"), "Today · " + summary(day()));
  $("profile").textContent = state.avatar;
  if (state.avatar === "Fox") {
    const img = node("img");
    img.src = "fox.png";
    img.alt = "Fox";
    $("profile").replaceChildren(img);
  }
  applyDim();
  for (const m of modes) {
    const custom = m.dataset.min === "custom";
    const selected =
      !state.timer.rest &&
      (custom
        ? ![0, 25, 50].includes(state.minutes)
        : +m.dataset.min === state.minutes);
    m.classList.toggle("selected", selected);
    m.disabled = state.timer.active;
    if (custom)
      m.replaceChildren(selected ? state.minutes + " min" : icon("sliders"));
  }
  if (ext) chrome.storage.local.set({ project: p.name });
  sources();
  tick();
}
window.addEventListener("storage", (event) => {
  if (event.key !== "fernside") return;
  state = read();
  if (dialog.open) dialog.close();
  render();
});
let currentWindow;
if (ext) {
  chrome.windows.getCurrent().then((w) => (currentWindow = w.id));
  if (location.search !== "?desk") document.body.classList.add("panel");
  $("panel").onclick = () =>
    chrome.sidePanel
      .open({ windowId: currentWindow })
      .catch(() => toast("Click the LockedIn toolbar icon to open the panel."));
  $("expand").onclick = () => chrome.runtime.sendMessage({ desk: true });
  async function clips() {
    await navigator.locks.request("fernside-clips", async () => {
      const all = await chrome.storage.local.get(null);
      const keys = Object.keys(all).filter((k) => k.startsWith("clip:"));
      if (!keys.length) return;
      state = read();
      for (const key of keys) {
        const c = all[key];
        if (!safe(c.url)) continue;
        const p = state.projects.find((p) => p.name === c.project) || project();
        if (!p.links.some((l) => l.url === c.url))
          p.links.push({ title: c.title || c.url, url: c.url });
        if (c.quote) p.notes += "\n\n“" + c.quote + "”\n" + c.url + "\n";
      }
      if (!save()) return;
      if (dialog.open) dialog.close();
      await chrome.storage.local.remove(keys);
      chrome.action.setBadgeText({ text: "" });
      render();
      toast("Saved to LockedIn");
    });
  }
  chrome.storage.local.onChanged.addListener((changes) => {
    if (
      Object.keys(changes).some(
        (k) => k.startsWith("clip:") && changes[k].newValue,
      )
    )
      clips();
  });
  clips();
} else $("panel").hidden = true;
render();

$("recall").onclick = () => {
  const p = project();
  if (!p.notes.trim()) {
    toast("Write or clip a note first, then try recalling it.");
    $("notes").focus();
    return;
  }
  const draft = (p.recallDraft ??= {
    topic: p.goal || p.name,
    answer: "",
    correction: "",
  });
  const answer = field(
    "Explain the main idea from memory",
    draft.answer,
    "textarea",
  );
  answer.className = "recall-answer";
  answer.rows = 5;
  answer.oninput = () => {
    draft.answer = answer.value;
    save();
  };
  const correction = field(
    "What did you miss or want to review?",
    draft.correction,
    "textarea",
  );
  correction.oninput = () => {
    draft.correction = correction.value;
    save();
  };
  function record() {
    if (!answer.value.trim()) return toast("Write your explanation first.");
    const date = day();
    const text = ["Recall · " + draft.topic, answer.value.trim()];
    if (correction.value.trim())
      text.push("Review · " + correction.value.trim());
    const previous = p.journal[date] || "";
    p.journal[date] = [previous, text.join("\n")].filter(Boolean).join("\n\n");
    delete p.recallDraft;
    if (!save()) {
      p.journal[date] = previous;
      p.recallDraft = draft;
      return;
    }
    dialog.close();
    toast("Recall saved in today’s journal.");
  }
  const compare = button(
    "Compare with notes",
    () => {
      if (!answer.value.trim()) return toast("Try explaining the idea first.");
      modal(
        "Check your recall",
        node("strong", draft.topic),
        answer,
        node("small", "Your scratchpad"),
        node("p", p.notes, "recall-reference"),
        correction,
        button("Save to journal", record, "accent"),
      );
      correction.focus();
    },
    "accent",
  );
  modal("Recall", node("strong", draft.topic), answer, compare);
  answer.focus();
};
