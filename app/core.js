const Core = (() => {
  function day(d = new Date()) {
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0"),
    ].join("-");
  }
  function elapsed(timer, now = Date.now()) {
    const delta = timer.start === null ? 0 : Math.max(0, now - timer.start);
    return Math.min(timer.limit || Infinity, timer.bank + delta);
  }
  function clock(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return [Math.floor(s / 60), s % 60]
      .map((n) => String(n).padStart(2, "0"))
      .join(":");
  }
  function safe(value) {
    try {
      const url = new URL(value);
      if (
        ["https:", "http:"].includes(url.protocol) &&
        !url.username &&
        !url.password
      )
        return url.href;
    } catch {}
    return "";
  }
  function music(value) {
    return (
      safe(value).match(
        /^https:\/\/open\.spotify\.com\/(?:intl-[\w-]+\/)?((?:album|playlist|track|episode|show)\/[a-zA-Z0-9]{22})(?:[?#/]|$)/,
      )?.[1] || ""
    );
  }
  // Import dated items only. Calendar dates stay on the original day for floating times.
  function calendar(text) {
    const items = [];
    for (const event of text
      .replace(/\r?\n[ \t]/g, "")
      .split(/BEGIN:VEVENT/i)
      .slice(1)) {
      const body = event.split(/END:VEVENT/i)[0];
      const date = body.match(
        /^DTSTART(?:;[^:\r\n]*)?:(\d{4})(\d\d)(\d\d)(T\d{6}Z)?/im,
      );
      const title = body
        .match(/^SUMMARY(?:;[^:\r\n]*)?:(.+)/im)?.[1]
        ?.trim()
        .replace(/\\([,;\\])/g, "$1");
      if (!date || !title || /^STATUS:CANCELLED/im.test(body)) continue;
      let due = date.slice(1, 4).join("-");
      if (date[4])
        due = day(new Date(due + date[4].replace(/(T..)(..)(..)/, "$1:$2:$3")));
      if (day(new Date(due + "T12:00")) === due)
        items.push({ title, due, done: false });
    }
    return items;
  }
  // Only accept data shaped like a local export. Never restart an old timer.
  function restore(text) {
    const data = JSON.parse(text);
    const string = (v) => typeof v === "string";
    const record = (v) =>
      v !== null && typeof v === "object" && !Array.isArray(v);
    const date = (v) =>
      string(v) &&
      /^\d{4}-\d{2}-\d{2}$/.test(v) &&
      day(new Date(v + "T12:00")) === v;
    const validProject = (p) =>
      record(p) &&
      string(p.name) &&
      p.name.trim() &&
      string(p.notes) &&
      string(p.goal) &&
      Array.isArray(p.links) &&
      p.links.every(
        (l) => record(l) && string(l.title) && string(l.url) && safe(l.url),
      ) &&
      Array.isArray(p.tasks) &&
      p.tasks.every(
        (t) =>
          record(t) &&
          string(t.title) &&
          date(t.due) &&
          typeof t.done === "boolean",
      ) &&
      record(p.journal) &&
      Object.entries(p.journal).every(
        ([d, entry]) => date(d) && string(entry),
      ) &&
      (p.recallDraft === undefined ||
        (record(p.recallDraft) &&
          ["topic", "answer", "correction"].every((k) =>
            string(p.recallDraft[k]),
          )));
    if (
      !record(data) ||
      !Array.isArray(data.projects) ||
      !data.projects.every(validProject) ||
      !Number.isInteger(data.current) ||
      !data.projects[data.current] ||
      !Array.isArray(data.history) ||
      !data.history.every(
        (h) =>
          record(h) &&
          date(h.day) &&
          Number.isSafeInteger(h.ms) &&
          h.ms >= 0 &&
          ["project", "goal", "reflection", "next"].every((k) => string(h[k])),
      ) ||
      !Number.isInteger(data.minutes) ||
      data.minutes < 0 ||
      data.minutes > 240 ||
      !Number.isInteger(data.dim) ||
      data.dim < 0 ||
      data.dim > 100 ||
      !["Fox", "🐼", "🐱", "🐸"].includes(data.avatar) ||
      !string(data.music) ||
      !data.music ||
      music("https://open.spotify.com/" + data.music) !== data.music
    )
      throw Error("Invalid backup");
    return data;
  }
  return { day, elapsed, clock, safe, music, calendar, restore };
})();
if (typeof module !== "undefined") module.exports = Core;
