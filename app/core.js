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
  return { day, elapsed, clock, safe, music, calendar };
})();
if (typeof module !== "undefined") module.exports = Core;
