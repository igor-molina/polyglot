// Minimal stand-in for the extension APIs, so the real content script and
// background router can run in an ordinary page (dev/preview.html) with live
// reload, devtools and no extension install.

const params = new URLSearchParams(location.search);
const locale = params.get('locale') || 'pt_BR';
const messages = await (await fetch(`../_locales/${locale}/messages.json`)).json();

const store = {
  trigger: params.get('trigger') || 'icon',
  theme: params.get('theme') || 'auto',
  fontSize: params.get('size') || 'medium',
};
if (params.get('target')) store.targetLang = params.get('target');

const storageListeners = [];

globalThis.chrome = {
  i18n: {
    getMessage: (key, subs = []) =>
      (messages[key]?.message || '').replace(/\$(\d)/g, (_, i) => subs[i - 1] ?? ''),
    getUILanguage: () => locale.replace('_', '-'),
    // No CLD outside an extension: detection falls back to script + page language.
    detectLanguage: async () => ({ isReliable: false, languages: [] }),
  },
  storage: {
    sync: {
      get: async () => ({ ...store }),
      set: async (patch) => {
        Object.assign(store, patch);
        for (const listener of storageListeners) listener(patch, 'sync');
      },
      clear: async () => {},
    },
    onChanged: { addListener: (listener) => storageListeners.push(listener) },
  },
  runtime: {
    getManifest: () => ({ version: 'dev' }),
    sendMessage: (message) => handleMessage(message),
    onMessage: { addListener() {} },
    openOptionsPage: async () => {
      open('../src/options/options.html', '_blank');
    },
  },
};

// The extension uses a closed shadow root; open it here so devtools (and the
// ?tab= helper below) can reach inside.
const attachShadow = Element.prototype.attachShadow;
Element.prototype.attachShadow = function (init) {
  return attachShadow.call(this, { ...init, mode: 'open' });
};

// Imported only now: the modules read globalThis.chrome when they load.
const { handleMessage } = await import('../src/background/router.js');

for (const src of ['../src/content/styles.js', '../src/content/content.js']) {
  await new Promise((resolve, reject) => {
    const script = Object.assign(document.createElement('script'), { src, onload: resolve, onerror: reject });
    document.head.append(script);
  });
}

// ?select=<element id> selects that element's text and opens the card (or shows
// the bubble with ?trigger=icon); ?tab=<name> then switches tab. Makes
// screenshots and quick checks repeatable.
const target = params.get('select') && document.getElementById(params.get('select'));
if (target) {
  if (params.get('trigger') !== 'icon') await chrome.storage.sync.set({ trigger: 'auto' });
  await new Promise((resolve) => setTimeout(resolve, 200)); // content script reloads settings
  const range = document.createRange();
  range.selectNodeContents(target);
  getSelection().removeAllRanges();
  getSelection().addRange(range);
  document.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true }));

  const tab = params.get('tab');
  for (let i = 0; tab && i < 50; i++) {
    const button = document.querySelector('polyglot-root')?.shadowRoot?.querySelector(`[data-tab="${tab}"]`);
    if (button) {
      // Wait for the first lookup so its auto-fallback does not override the click.
      await new Promise((resolve) => setTimeout(resolve, 1500));
      button.click();
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

for (const select of document.querySelectorAll('[data-param]')) {
  select.value = params.get(select.dataset.param) || select.value;
  select.addEventListener('change', () => {
    params.set(select.dataset.param, select.value);
    params.delete('select');
    location.search = params;
  });
}
