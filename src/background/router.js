// Answers messages from content scripts. Kept free of extension wiring so the
// dev preview page (dev/preview.html) can run it directly.

import { detectLanguage } from './detect.js';
import { LookupError, LruCache } from './http.js';
import { lookupDictionary } from './providers/wiktionary.js';
import { lookupWikipedia } from './providers/wikipedia.js';
import { translate } from './providers/translate.js';
import { getSettings } from '../shared/settings.js';
import { baseLang, sameLanguage } from '../shared/languages.js';

const api = globalThis.browser ?? globalThis.chrome;
const cache = new LruCache(300);

async function cached(key, compute) {
  const hit = cache.get(key);
  if (hit) return hit;
  const value = await compute();
  cache.set(key, value);
  return value;
}

async function lookup({ kind, text, lang }) {
  const settings = await getSettings();
  switch (kind) {
    case 'dictionary':
      return cached(`dict|${lang}|${text}`, () => lookupDictionary(text, lang));
    case 'wikipedia':
      return cached(`wiki|${lang}|${settings.targetLang}|${text}`, () =>
        lookupWikipedia(text, lang, baseLang(settings.targetLang)),
      );
    case 'translation': {
      const to = sameLanguage(lang, settings.targetLang) ? settings.secondaryLang : settings.targetLang;
      return cached(`tr|${settings.translationProvider}|${lang}|${to}|${text}`, () =>
        translate(text, lang, to, settings),
      );
    }
    default:
      throw new LookupError('unsupported', `Unknown lookup kind: ${kind}`);
  }
}

export async function handleMessage(message) {
  switch (message?.type) {
    case 'settings':
      return getSettings();
    case 'detect':
      return { lang: await detectLanguage(message.text, message.pageLang) };
    case 'lookup':
      try {
        return { ok: true, data: await lookup(message) };
      } catch (err) {
        return { ok: false, error: err?.code || 'network', message: err?.message };
      }
    case 'openOptions':
      await api.runtime.openOptionsPage();
      return {};
    default:
      return undefined;
  }
}
