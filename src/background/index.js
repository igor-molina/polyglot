// Background worker: answers lookups from content scripts, owns the context menu
// and the keyboard shortcut. Runs as a service worker in Chromium browsers and
// as an event page in Firefox (the manifest declares both).

import { handleMessage } from './router.js';

const api = globalThis.browser ?? globalThis.chrome;
const MENU_ID = 'polyglot-lookup';

// sendResponse + `return true` is the form both Chrome and Firefox accept.
api.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  handleMessage(message).then(sendResponse, (err) =>
    sendResponse({ ok: false, error: 'network', message: String(err) }),
  );
  return true;
});

async function createMenu() {
  await api.contextMenus.removeAll();
  api.contextMenus.create({
    id: MENU_ID,
    title: api.i18n.getMessage('contextMenuLookup'),
    contexts: ['selection'],
  });
}

api.runtime.onInstalled.addListener(createMenu);
api.runtime.onStartup.addListener(createMenu);

api.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID || !tab?.id) return;
  api.tabs
    .sendMessage(tab.id, { type: 'lookup-selection', text: info.selectionText }, { frameId: info.frameId ?? 0 })
    .catch(() => {});
});

api.commands.onCommand.addListener(async (command) => {
  if (command !== 'lookup-selection') return;
  const [tab] = await api.tabs.query({ active: true, currentWindow: true });
  if (tab?.id) api.tabs.sendMessage(tab.id, { type: 'lookup-selection' }).catch(() => {});
});
