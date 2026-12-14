// Article summaries from Wikipedia's REST API (about 340 language editions).

import { fetchJson, LookupError, WIKIMEDIA_HEADERS } from '../http.js';
import { wikipediaSubdomain } from '../../shared/languages.js';

function base(lang) {
  return `https://${wikipediaSubdomain(lang)}.wikipedia.org`;
}

async function summary(lang, title) {
  const url = `${base(lang)}/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}?redirect=true`;
  const data = await fetchJson(url, { headers: WIKIMEDIA_HEADERS });
  if (!data.extract && data.type !== 'disambiguation') throw new LookupError('not_found');
  return {
    title: data.title,
    description: data.description || '',
    extract: data.extract || '',
    disambiguation: data.type === 'disambiguation',
    thumbnail: data.thumbnail?.source || '',
    url: data.content_urls?.desktop?.page || `${base(lang)}/wiki/${encodeURIComponent(data.title)}`,
    lang: data.lang || lang,
    dir: data.dir || 'ltr',
  };
}

async function search(lang, term) {
  const params = new URLSearchParams({
    action: 'query',
    list: 'search',
    srsearch: term,
    srlimit: '1',
    srprop: '',
    format: 'json',
    formatversion: '2',
    origin: '*', // anonymous CORS; lets the dev preview page call it too
  });
  const data = await fetchJson(`${base(lang)}/w/api.php?${params}`, { headers: WIKIMEDIA_HEADERS });
  const hit = data.query?.search?.[0];
  if (!hit) throw new LookupError('not_found');
  return hit.title;
}

/**
 * Looks the term up in the edition of the text's own language (with a full-text
 * search as a fallback), then in the reader's language by exact title.
 */
export async function lookupWikipedia(term, lang, readerLang) {
  const attempts = [];
  if (lang) attempts.push({ lang, allowSearch: true });
  if (readerLang && wikipediaSubdomain(readerLang) !== wikipediaSubdomain(lang)) {
    attempts.push({ lang: readerLang, allowSearch: !lang });
  }
  if (!attempts.length) attempts.push({ lang: 'en', allowSearch: true });

  for (const { lang: edition, allowSearch } of attempts) {
    try {
      return await summary(edition, term);
    } catch (err) {
      if (err.code !== 'not_found') throw err;
    }
    if (!allowSearch) continue;
    try {
      return await summary(edition, await search(edition, term));
    } catch (err) {
      if (err.code !== 'not_found') throw err;
    }
  }
  throw new LookupError('not_found');
}
