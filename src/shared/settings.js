// User settings, persisted in storage.sync so they follow the user's browser
// profile across devices.

import { baseLang, normalizeLang } from './languages.js';

const api = globalThis.browser ?? globalThis.chrome;

function uiLanguage() {
  try {
    return normalizeLang(api.i18n.getUILanguage()) || 'en';
  } catch {
    return 'en';
  }
}

export function defaultSettings() {
  const ui = uiLanguage();
  // Translation targets only distinguish regional variants for pt and zh.
  const target = ['pt', 'zh'].includes(baseLang(ui)) ? ui : baseLang(ui);
  return {
    enabled: true,
    /** 'icon': show a small button next to the selection; 'auto': open at once;
     *  'modifier': open only when the modifier key is held while selecting. */
    trigger: 'icon',
    modifierKey: 'alt',
    targetLang: target,
    /** Used when the selected text is already in the target language. */
    secondaryLang: baseLang(target) === 'en' ? 'es' : 'en',
    tabs: { dictionary: true, wikipedia: true, translation: true },
    /** 'auto' tries Wikimedia MinT, then MyMemory. */
    translationProvider: 'auto',
    libreTranslateUrl: '',
    libreTranslateKey: '',
    theme: 'auto',
    fontSize: 'medium',
    maxChars: 1000,
    disabledSites: [],
  };
}

export async function getSettings() {
  const defaults = defaultSettings();
  const stored = await api.storage.sync.get(null);
  return {
    ...defaults,
    ...stored,
    tabs: { ...defaults.tabs, ...(stored.tabs || {}) },
  };
}

export async function saveSettings(patch) {
  await api.storage.sync.set(patch);
}

export async function resetSettings() {
  await api.storage.sync.clear();
}
