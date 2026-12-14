// Machine translation providers.
//
// - MinT (Wikimedia): open models, ~250 languages, free, no key. Needs a known
//   source language.
// - MyMemory: free with a daily quota (5,000 chars/day without a key), detects
//   the source language. Quality varies: it mixes in crowd translation memory.
// - LibreTranslate: open source, self-hostable; the user supplies URL and key.

import { escapeHtml, fetchJson, htmlToText, LookupError } from '../http.js';
import { baseLang, normalizeLang } from '../../shared/languages.js';

/** MinT uses bare ISO 639 codes, with a few legacy ones. */
function mintCode(lang) {
  const base = baseLang(lang);
  return { fil: 'tl' }[base] || base;
}

async function mint(text, from, to) {
  if (!from) throw new LookupError('unsupported', 'MinT needs a source language');
  const source = mintCode(from);
  const target = mintCode(to);
  const html = text
    .split(/\n+/)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('');
  const data = await fetchJson(`https://cxserver.wikimedia.org/v2/translate/${source}/${target}/MinT`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ html }),
    timeout: 20000,
  }).catch((err) => {
    // cxserver answers 404 "Provider not supported" for pairs it cannot do.
    throw err.code === 'not_found' ? new LookupError('unsupported') : err;
  });
  const translation = htmlToText(data.contents || '');
  if (!translation) throw new LookupError('not_found');
  return { text: translation, from: source };
}

async function myMemory(text, from, to) {
  if (new TextEncoder().encode(text).length > 500) throw new LookupError('too_long');
  const params = new URLSearchParams({
    q: text,
    langpair: `${from ? normalizeLang(from) : 'autodetect'}|${normalizeLang(to)}`,
  });
  const data = await fetchJson(`https://api.mymemory.translated.net/get?${params}`);
  if (data.quotaFinished) throw new LookupError('quota');
  if (String(data.responseStatus) !== '200') throw new LookupError('http', data.responseDetails);
  const translation = data.responseData?.translatedText;
  if (!translation) throw new LookupError('not_found');
  return {
    text: htmlToText(translation),
    from: baseLang(data.responseData?.detectedLanguage) || baseLang(from),
  };
}

async function libreTranslate(text, from, to, settings) {
  const url = (settings.libreTranslateUrl || '').trim().replace(/\/+$/, '');
  if (!url) throw new LookupError('unsupported', 'LibreTranslate URL is not set');
  const data = await fetchJson(`${url}/translate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      q: text,
      source: from ? baseLang(from) : 'auto',
      target: baseLang(to),
      format: 'text',
      ...(settings.libreTranslateKey ? { api_key: settings.libreTranslateKey } : {}),
    }),
    timeout: 20000,
  });
  if (!data.translatedText) throw new LookupError('not_found');
  return { text: data.translatedText, from: baseLang(data.detectedLanguage?.language) || baseLang(from) };
}

const PROVIDERS = {
  mint: { name: 'Wikimedia MinT', run: mint },
  mymemory: { name: 'MyMemory', run: myMemory },
  libretranslate: { name: 'LibreTranslate', run: libreTranslate },
};

const CHAINS = {
  auto: ['mint', 'mymemory'],
  mint: ['mint', 'mymemory'],
  mymemory: ['mymemory'],
  libretranslate: ['libretranslate'],
};

/**
 * Translates with the configured provider, falling back down the chain when a
 * provider cannot handle the language pair or is unavailable.
 */
export async function translate(text, from, to, settings) {
  const chain = CHAINS[settings.translationProvider] || CHAINS.auto;
  let lastError = new LookupError('unsupported');
  for (const id of chain) {
    try {
      const result = await PROVIDERS[id].run(text, from, to, settings);
      return { ...result, to: normalizeLang(to), provider: PROVIDERS[id].name };
    } catch (err) {
      lastError = err instanceof LookupError ? err : new LookupError('network', err?.message);
    }
  }
  throw lastError;
}
