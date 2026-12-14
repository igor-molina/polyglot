// Dictionary lookups through the English Wiktionary REST API, which has entries
// for words in thousands of languages (definitions are written in English).
// Definitions come back as HTML and are reduced to plain text here.

import { fetchJson, htmlToText, LookupError, WIKIMEDIA_HEADERS } from '../http.js';
import { baseLang } from '../../shared/languages.js';

const ENDPOINT = 'https://en.wiktionary.org/api/rest_v1/page/definition/';

// Innermost list first, so nested lists are removed level by level.
const INNER_LIST = /<(ol|ul|dl)\b[^>]*>(?:(?!<(?:ol|ul|dl)\b)[\s\S])*?<\/\1>/gi;

/** A definition's own text: sub-senses (nested lists) are listed separately by
 *  the API, so they are dropped here to avoid showing them twice. */
export function definitionText(html) {
  let previous;
  let current = String(html);
  do {
    previous = current;
    current = current.replace(INNER_LIST, '');
  } while (current !== previous);
  return htmlToText(current).replace(/\s+/g, ' ').trim();
}

function candidates(term) {
  const lower = term.toLocaleLowerCase();
  const capitalized = lower.charAt(0).toLocaleUpperCase() + lower.slice(1);
  return [...new Set([term, lower, capitalized])];
}

function toTitle(term) {
  return encodeURIComponent(term.replace(/ /g, '_'));
}

/**
 * @returns {Promise<{term: string, url: string, entries: Array<{
 *   language: string, langCode: string, partOfSpeech: string,
 *   definitions: Array<{text: string, examples: string[]}>}>}>}
 */
export async function lookupDictionary(term, lang) {
  const wanted = baseLang(lang);
  for (const candidate of candidates(term)) {
    let data;
    try {
      data = await fetchJson(ENDPOINT + toTitle(candidate), { headers: WIKIMEDIA_HEADERS });
    } catch (err) {
      if (err.code === 'not_found') continue;
      throw err;
    }

    // One entry per language + part of speech: Wiktionary splits them by
    // etymology, which would show e.g. "Noun: a cat" twice.
    const byKey = new Map();
    for (const [langCode, list] of Object.entries(data)) {
      for (const entry of list) {
        const key = `${langCode}|${entry.partOfSpeech}`;
        const merged = byKey.get(key) || { language: entry.language, langCode, partOfSpeech: entry.partOfSpeech, definitions: [] };
        for (const d of entry.definitions || []) {
          const text = definitionText(d.definition || '');
          if (!text || merged.definitions.some((existing) => existing.text === text)) continue;
          merged.definitions.push({ text, examples: (d.examples || []).map(definitionText).filter(Boolean).slice(0, 2) });
        }
        if (merged.definitions.length) byKey.set(key, merged);
      }
    }
    const entries = [...byKey.values()];
    if (!entries.length) continue;

    // Entries in the language of the text first; the rest keep Wiktionary's order.
    entries.sort((a, b) => (b.langCode === wanted) - (a.langCode === wanted));

    return {
      term: candidate,
      url: `https://en.wiktionary.org/wiki/${toTitle(candidate)}`,
      entries,
    };
  }
  throw new LookupError('not_found');
}
