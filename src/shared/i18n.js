// Localization for the extension's own pages: every element with
// data-i18n="key" gets the message for that key as its text.

const api = globalThis.browser ?? globalThis.chrome;

export const t = (key, ...subs) => api.i18n.getMessage(key, subs) || key;

export const uiLanguage = () => api.i18n.getUILanguage();

export function localizePage(root = document) {
  document.documentElement.lang = uiLanguage();
  document.documentElement.dir = api.i18n.getMessage('@@bidi_dir') || 'ltr';
  for (const el of root.querySelectorAll('[data-i18n]')) {
    el.textContent = t(el.dataset.i18n);
  }
  for (const el of root.querySelectorAll('[data-i18n-title]')) {
    el.title = t(el.dataset.i18nTitle);
  }
}
