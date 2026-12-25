// Creates the offscreen audio document, hands it tab streams and keeps the badge in step.
let creating;

async function ensureOffscreen() {
  if (await hasOffscreen()) return;
  creating ??= chrome.offscreen.createDocument({
    url: 'offscreen.html',
    reasons: ['USER_MEDIA'],
    justification: 'Process the tab audio with a bass filter.',
  }).finally(() => { creating = undefined; });
  await creating;
}

async function hasOffscreen() {
  return (await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] })).length > 0;
}

const toOffscreen = (message) => chrome.runtime.sendMessage({ target: 'offscreen', ...message });
const badge = (tabId, on) => chrome.action.setBadgeText({ tabId, text: on ? 'ON' : '' }).catch(() => {});

async function start(tabId, db) {
  await ensureOffscreen();
  const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tabId });
  const reply = await toOffscreen({ type: 'start', tabId, streamId, db });
  if (!reply?.ok) throw new Error(reply?.error || 'Audio engine did not answer');
  await chrome.action.setBadgeBackgroundColor({ color: '#e3b04b' });
  await badge(tabId, true);
}

async function stop(tabId) {
  if (!(await hasOffscreen())) return;
  const reply = await toOffscreen({ type: 'stop', tabId });
  await badge(tabId, false);
  // Closing a tab can stop it twice (tab removed and track ended), so it may be closed already.
  if (reply?.remaining === 0) await chrome.offscreen.closeDocument().catch(() => {});
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.target !== 'background') return;
  const action = message.type === 'start' ? start : stop;
  action(message.tabId, message.db).then(
    () => sendResponse({ ok: true }),
    (error) => { console.warn(error); sendResponse({ ok: false }); },
  );
  return true;
});

chrome.tabs.onRemoved.addListener((tabId) => stop(tabId).catch(() => {}));

// Chrome clears a tab's badge when it loads a new page; the boost itself keeps running.
chrome.tabs.onUpdated.addListener(async (tabId, info) => {
  if (info.status !== 'loading' || !(await hasOffscreen())) return;
  if ((await toOffscreen({ type: 'isOn', tabId }))?.on) badge(tabId, true);
});

// A captured tab cannot go truly fullscreen by itself, so fullscreen the window for it.
chrome.tabCapture.onStatusChanged.addListener(async ({ tabId, status, fullscreen }) => {
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  if (!tab) return;
  const window = await chrome.windows.get(tab.windowId);
  const key = `window${window.id}`;
  const { [key]: previous } = await chrome.storage.session.get(key);
  if (fullscreen && status === 'active') {
    if (window.state === 'fullscreen') return;
    await chrome.storage.session.set({ [key]: window.state });
    await chrome.windows.update(window.id, { state: 'fullscreen' });
  } else if (previous) {
    await chrome.storage.session.remove(key);
    await chrome.windows.update(window.id, { state: previous });
  }
});
