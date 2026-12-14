// Language detection for the selected text.
//
// Statistical detectors (the browser's built-in CLD) are good on sentences but
// unreliable on the single words people usually look up. So three signals are
// combined: the writing system of the text, the page's declared language and
// the detector's guess.

import { baseLang } from '../shared/languages.js';

/** Writing systems with the languages that use them, most likely first. */
const SCRIPTS = [
  { name: 'Kana', re: /[\p{Script=Hiragana}\p{Script=Katakana}]/u, langs: ['ja'] },
  { name: 'Hangul', re: /\p{Script=Hangul}/u, langs: ['ko'] },
  { name: 'Han', re: /\p{Script=Han}/u, langs: ['zh', 'ja'] },
  { name: 'Thai', re: /\p{Script=Thai}/u, langs: ['th'] },
  { name: 'Lao', re: /\p{Script=Lao}/u, langs: ['lo'] },
  { name: 'Khmer', re: /\p{Script=Khmer}/u, langs: ['km'] },
  { name: 'Myanmar', re: /\p{Script=Myanmar}/u, langs: ['my'] },
  { name: 'Tibetan', re: /\p{Script=Tibetan}/u, langs: ['bo', 'dz'] },
  { name: 'Georgian', re: /\p{Script=Georgian}/u, langs: ['ka'] },
  { name: 'Armenian', re: /\p{Script=Armenian}/u, langs: ['hy'] },
  { name: 'Greek', re: /\p{Script=Greek}/u, langs: ['el'] },
  { name: 'Hebrew', re: /\p{Script=Hebrew}/u, langs: ['he', 'yi'] },
  { name: 'Arabic', re: /\p{Script=Arabic}/u, langs: ['ar', 'fa', 'ur', 'ps', 'ug', 'sd', 'ku'] },
  { name: 'Thaana', re: /\p{Script=Thaana}/u, langs: ['dv'] },
  { name: 'Devanagari', re: /\p{Script=Devanagari}/u, langs: ['hi', 'mr', 'ne', 'sa', 'mai', 'bho'] },
  { name: 'Bengali', re: /\p{Script=Bengali}/u, langs: ['bn', 'as'] },
  { name: 'Gurmukhi', re: /\p{Script=Gurmukhi}/u, langs: ['pa'] },
  { name: 'Gujarati', re: /\p{Script=Gujarati}/u, langs: ['gu'] },
  { name: 'Oriya', re: /\p{Script=Oriya}/u, langs: ['or'] },
  { name: 'Tamil', re: /\p{Script=Tamil}/u, langs: ['ta'] },
  { name: 'Telugu', re: /\p{Script=Telugu}/u, langs: ['te'] },
  { name: 'Kannada', re: /\p{Script=Kannada}/u, langs: ['kn'] },
  { name: 'Malayalam', re: /\p{Script=Malayalam}/u, langs: ['ml'] },
  { name: 'Sinhala', re: /\p{Script=Sinhala}/u, langs: ['si'] },
  { name: 'Ethiopic', re: /\p{Script=Ethiopic}/u, langs: ['am', 'ti'] },
  {
    name: 'Cyrillic',
    re: /\p{Script=Cyrillic}/u,
    langs: ['ru', 'uk', 'be', 'bg', 'sr', 'mk', 'kk', 'ky', 'mn', 'tg', 'tt', 'ba', 'cv'],
  },
  { name: 'Latin', re: /\p{Script=Latin}/u, langs: null },
];

const NON_LATIN_LANGS = new Set(SCRIPTS.flatMap((s) => s.langs || []));

/** The script most letters of the text are written in. Any kana makes it Japanese. */
export function dominantScript(text) {
  const counts = new Map();
  for (const char of text) {
    const script = SCRIPTS.find((s) => s.re.test(char));
    if (script) counts.set(script, (counts.get(script) || 0) + 1);
  }
  const kana = SCRIPTS[0];
  if (counts.has(kana)) return kana;
  let best = null;
  for (const [script, count] of counts) {
    if (!best || count > counts.get(best)) best = script;
  }
  return best;
}

/**
 * @param {string} text the selected text
 * @param {string} pageLang the page's <html lang>, possibly empty
 * @param {{isReliable?: boolean, languages?: {language: string, percentage: number}[]}} [detection]
 *        result of i18n.detectLanguage
 * @returns {string} a base language code, or '' when nothing is known
 */
export function resolveLanguage(text, pageLang, detection) {
  const script = dominantScript(text);
  const guess = baseLang(detection?.languages?.[0]?.language);
  const detected = guess && guess !== 'un' && guess !== 'und' ? guess : '';
  const reliable = !!detection?.isReliable && !!detected;
  const page = baseLang(pageLang);

  if (script?.langs) {
    const langs = script.langs;
    if (reliable && langs.includes(detected)) return detected;
    if (langs.includes(page)) return page;
    if (langs.includes(detected)) return detected;
    return langs[0];
  }

  if (reliable) return detected;
  if (page && !NON_LATIN_LANGS.has(page)) return page;
  return detected;
}

const api = globalThis.browser ?? globalThis.chrome;

export async function detectLanguage(text, pageLang) {
  let detection;
  try {
    detection = await api.i18n.detectLanguage(text);
  } catch {
    detection = undefined;
  }
  return resolveLanguage(text, pageLang, detection);
}
