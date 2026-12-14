const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
function setup() {
  const handlers = {},
    tabs = new Map(),
    clips = {},
    session = {};
  let seq = 0;
  const event = (key) => ({ addListener: (fn) => (handlers[key] = fn) });
  const storage = (store) => ({
    get: async (key) => ({ [key]: store[key] }),
    set: async (data) => Object.assign(store, data),
  });
  const chrome = {
    sidePanel: { setPanelBehavior() {} },
    contextMenus: { onClicked: event("clip") },
    action: { setBadgeText() {} },
    storage: { local: storage(clips), session: storage(session) },
    tabs: {
      create: async ({ url }) => {
        tabs.set(++seq, url);
        return { id: seq };
      },
      update: async (id) => {
        if (!tabs.has(id)) throw Error("Closed");
        return { windowId: 1 };
      },
    },
    windows: { update: async () => {} },
    runtime: {
      id: "fern",
      onMessage: event("message"),
      onInstalled: event("install"),
    },
    alarms: { onAlarm: event("alarm") },
  };
  vm.runInNewContext(
    fs.readFileSync(require.resolve("../app/worker.js"), "utf8"),
    { chrome, crypto: require("node:crypto"), URL },
  );
  return { handlers, tabs, clips };
}
test("existing source reused until closed, invalid messages ignored", async () => {
  const { handlers, tabs } = setup();
  const url = "https://example.com/";
  const sender = { id: "fern" };
  await handlers.message({ url }, { id: "other" });
  await handlers.message({ url: "javascript:void(0)" }, sender);
  assert.equal(tabs.size, 0);
  await handlers.message({ url }, sender);
  await handlers.message({ url }, sender);
  assert.equal(tabs.size, 1);
  tabs.clear();
  await handlers.message({ url }, sender);
  assert.equal(tabs.get(2), url);
});
test("right-click selection retains project and source URL", async () => {
  const { handlers, clips } = setup();
  clips.project = "C++";
  await handlers.clip(
    { pageUrl: "https://example.org/", selectionText: "vector" },
    { title: "Reference" },
  );
  const clip = Object.entries(clips).find(([key]) =>
    key.startsWith("clip:"),
  )[1];
  assert.equal(clip.project, "C++");
  assert.equal(clip.quote, "vector");
  assert.equal(clip.url, "https://example.org/");
});
