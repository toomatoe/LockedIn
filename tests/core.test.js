const test = require("node:test");
const assert = require("node:assert/strict");
const { clock, elapsed, safe, music, calendar, day } = require("../app/core");
test("pauses and resumed time, capped at deadline", () => {
  const t = { start: null, bank: 1234, limit: 60000 };
  assert.equal(elapsed(t, 100000), 1234);
  t.start = 500;
  assert.equal(elapsed(t, 1000), 1734);
  assert.equal(elapsed(t, 999999), 60000);
});
test("open timer with clock adjustments", () => {
  const t = { start: 500, bank: 400, limit: 0 };
  assert.equal(elapsed(t, 0), 400);
  assert.equal(elapsed(t, 7200500), 7200400);
  assert.equal(clock(7200000), "120:00");
  assert.equal(clock(1), "00:01");
  assert.equal(clock(0), "00:00");
});
test("web links exclude executable and credential-bearing URLs", () => {
  for (const v of [
    "javascript:alert(1)",
    "data:text/html,test",
    "https://me:pass@example.org",
    "file:///test",
  ])
    assert.equal(safe(v), "");
  assert.equal(safe("https://example.org"), "https://example.org/");
});
test("embeds accept only Spotify resource identifiers", () => {
  const path = "playlist/37i9dQZF1DWZeKCadgRdKQ";
  assert.equal(music("https://open.spotify.com/" + path + "?si=foo"), path);
  assert.equal(music("https://open.spotify.com.evil.org/" + path), "");
  assert.equal(music("https://open.spotify.com/track/abc"), "");
});
test("calendar handles folded titles and ignores cancelled or invalid dates", () => {
  const event = (date, extra = "") =>
    "BEGIN:VEVENT\r\nSUMMARY:Study\\, part\r\n  one\r\nDTSTART;VALUE=DATE:" +
    date +
    "\r\n" +
    extra +
    "\r\nEND:VEVENT\r\n";
  const data =
    event("20261215") +
    event("20260230") +
    event("20261217", "STATUS:CANCELLED");
  assert.deepEqual(calendar(data), [
    { title: "Study, part one", due: "2026-12-15", done: false },
  ]);
});
test("UTC calendar dates use device timezone", () => {
  assert.equal(
    calendar(
      "BEGIN:VEVENT\nSUMMARY:Lab\nDTSTART:20261215T010000Z\nEND:VEVENT",
    )[0].due,
    day(new Date("2026-12-15T01:00:00Z")),
  );
});
