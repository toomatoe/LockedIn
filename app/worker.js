chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install") openDesk();
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "clip",
      title: "Save to LockedIn",
      contexts: ["page", "link", "selection"],
      documentUrlPatterns: ["https://*/*", "http://*/*"],
    });
    chrome.contextMenus.create({
      id: "desk",
      title: "Open LockedIn desk",
      contexts: ["action"],
    });
  });
});
async function openDesk() {
  const url = chrome.runtime.getURL("index.html?desk");
  const [existing] = await chrome.runtime.getContexts({
    contextTypes: ["TAB"],
    documentUrls: [url],
  });
  if (existing) {
    try {
      await chrome.tabs.update(existing.tabId, { active: true });
      await chrome.windows.update(existing.windowId, { focused: true });
      return;
    } catch {}
  }
  return chrome.tabs.create({ url });
}
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "desk") return openDesk();
  const url = info.linkUrl || info.pageUrl;
  if (!/^https?:\/\//i.test(url)) return;
  const { project = "Study" } = await chrome.storage.local.get("project");
  const key = "clip:" + crypto.randomUUID();
  await chrome.storage.local.set({
    [key]: {
      project,
      url,
      title: info.linkUrl ? new URL(url).hostname : tab.title,
      quote: info.selectionText || "",
    },
  });
  chrome.action.setBadgeText({ text: "+" });
});
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "bell") chrome.action.setBadgeText({ text: "Done" });
});
// Remember only tabs opened from a source. Other browser tabs are never enumerated.
chrome.runtime.onMessage.addListener(async ({ url, desk }, sender) => {
  if (sender.id === chrome.runtime.id && desk === true) return openDesk();
  if (sender.id !== chrome.runtime.id || !/^https?:\/\//.test(url)) return;
  const key = "source:" + url;
  const id = (await chrome.storage.session.get(key))[key];
  if (id != null) {
    try {
      const tab = await chrome.tabs.update(id, { active: true });
      await chrome.windows.update(tab.windowId, { focused: true });
      return;
    } catch {}
  }
  const tab = await chrome.tabs.create({ url });
  await chrome.storage.session.set({ [key]: tab.id });
});
