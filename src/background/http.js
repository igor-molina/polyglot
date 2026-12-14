// Network helpers for the background worker. Lookups run here rather than in
// the content script so that page CSP and CORS rules never get in the way.

const VERSION = (globalThis.chrome ?? globalThis.browser)?.runtime?.getManifest?.().version ?? 'dev';

/** Wikimedia asks API clients to identify themselves. Browsers forbid setting
 *  User-Agent, so this header is the documented alternative. */
export const WIKIMEDIA_HEADERS = {
  'Api-User-Agent': `Polyglot-Extension/${VERSION} (browser extension)`,
};

export class LookupError extends Error {
  /** @param {'not_found'|'network'|'quota'|'unsupported'|'too_long'|'http'} code */
  constructor(code, message) {
    super(message || code);
    this.code = code;
  }
}

export async function fetchJson(url, { timeout = 10000, ...init } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  let response;
  try {
    response = await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    throw new LookupError('network', err?.message);
  } finally {
    clearTimeout(timer);
  }
  if (response.status === 404) throw new LookupError('not_found');
  if (response.status === 429) throw new LookupError('quota');
  if (!response.ok) throw new LookupError('http', `HTTP ${response.status}`);
  try {
    return await response.json();
  } catch {
    throw new LookupError('http', 'Invalid JSON');
  }
}

/** Small LRU cache: lookups repeat a lot while reading. */
export class LruCache {
  constructor(limit = 300) {
    this.limit = limit;
    this.map = new Map();
  }
  get(key) {
    if (!this.map.has(key)) return undefined;
    const value = this.map.get(key);
    this.map.delete(key);
    this.map.set(key, value);
    return value;
  }
  set(key, value) {
    this.map.delete(key);
    this.map.set(key, value);
    if (this.map.size > this.limit) this.map.delete(this.map.keys().next().value);
  }
}

const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** Service workers have no DOMParser, so plain-text extraction is done by hand.
 *  Only for trusted-shape API output; the content script renders it as text. */
export function htmlToText(html) {
  return String(html)
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>\s*/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
      if (entity[0] === '#') {
        const code = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : match;
      }
      return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
    })
    .replace(/[ \t]+\n/g, '\n')
    .trim();
}

export function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
