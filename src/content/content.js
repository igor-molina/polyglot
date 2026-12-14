// Polyglot content script: watches text selections and shows the lookup card.
// Classic script (content scripts cannot be ES modules); runs after styles.js.

(() => {
  if (globalThis.__polyglotLoaded) return;
  globalThis.__polyglotLoaded = true;

  const api = globalThis.browser ?? globalThis.chrome;
  const uiLang = api.i18n.getUILanguage();
  const t = (key, ...subs) => api.i18n.getMessage(key, subs) || key;

  const TABS = ['dictionary', 'wikipedia', 'translation'];
  const TAB_LABEL = { dictionary: 'tabDictionary', wikipedia: 'tabWikipedia', translation: 'tabTranslation' };
  const CARD_MAX_HEIGHT = 380;
  const MAX_ENTRIES = 4;
  const MAX_DEFS_PER_ENTRY = 5;

  // ---------------------------------------------------------------- settings

  let settings = null;
  async function loadSettings() {
    try {
      settings = await api.runtime.sendMessage({ type: 'settings' });
    } catch {
      settings = null; // extension reloaded or updated: this script is orphaned
    }
  }
  loadSettings();
  api.storage.onChanged.addListener(() => {
    loadSettings();
  });

  function isActiveHere() {
    if (!settings?.enabled) return false;
    const hostname = location.hostname;
    return !(settings.disabledSites || []).some((site) => hostname === site || hostname.endsWith(`.${site}`));
  }

  // --------------------------------------------------------------- DOM utils

  /** Element factory. Text children are always inserted as text nodes. */
  function h(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (value == null || value === false) continue;
      if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
      else if (key === 'class') el.className = value;
      else el.setAttribute(key, value === true ? '' : value);
    }
    for (const child of children.flat()) {
      if (child == null || child === false) continue;
      el.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
    return el;
  }

  // Icons are built with createElementNS: no innerHTML, so pages with Trusted
  // Types or strict CSP cannot interfere.
  const ICONS = {
    logo: ['M4 5h9a3 3 0 0 1 3 3v3H8l-4 3z', 'M20 10v9l-4-3h-5a3 3 0 0 1-3-3v-1'],
    speaker: ['M4 9v6h4l5 4V5L8 9z', 'M16 8.5a4.5 4.5 0 0 1 0 7', 'M18.5 6a8 8 0 0 1 0 12'],
    close: ['M6 6l12 12', 'M18 6L6 18'],
    gear: [
      'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
      'M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
    ],
    copy: ['M9 9h11v11H9z', 'M5 15H4V4h11v1'],
    check: ['M5 12l5 5L20 7'],
  };

  function icon(name) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    for (const d of ICONS[name]) {
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', d);
      svg.append(path);
    }
    return svg;
  }

  function languageName(code) {
    if (!code) return '';
    try {
      const name = new Intl.DisplayNames([uiLang], { type: 'language' }).of(code);
      return name ? name[0].toLocaleUpperCase(uiLang) + name.slice(1) : code;
    } catch {
      return code;
    }
  }

  // -------------------------------------------------------------- shadow host

  let host = null;
  let wrap = null;

  function ensureHost() {
    if (host?.isConnected) return;
    host = document.createElement('polyglot-root');
    host.style.cssText =
      'all: initial; position: absolute; top: 0; left: 0; width: 0; height: 0; z-index: 2147483647;';
    const root = host.attachShadow({ mode: 'closed' });
    // Constructed stylesheets are immune to the page's CSP, but Firefox content
    // scripts may refuse them (Xray wrappers), so check and fall back to <style>.
    let adopted = false;
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(globalThis.__polyglotCss);
      root.adoptedStyleSheets = [sheet];
      adopted = root.adoptedStyleSheets.length === 1;
    } catch {
      adopted = false;
    }
    if (!adopted) root.append(h('style', {}, globalThis.__polyglotCss));
    wrap = h('div', { class: 'wrap' });
    root.append(wrap);
    document.documentElement.append(host);
  }

  function applyAppearance() {
    let theme = settings?.theme || 'auto';
    if (theme === 'auto') theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    wrap.dataset.theme = theme;
    wrap.dataset.size = settings?.fontSize || 'medium';
  }

  function hide() {
    if (current) current.closed = true;
    current = null;
    if (wrap) wrap.replaceChildren();
    if ('speechSynthesis' in globalThis) speechSynthesis.cancel();
  }

  // ---------------------------------------------------------------- selection

  const EDGE_PUNCTUATION = /^[\p{P}\p{S}\s]+|[\p{P}\p{S}\s]+$/gu;
  const DENSE_SCRIPT = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;

  function readSelection() {
    const active = document.activeElement;
    let raw = '';
    let anchor = null; // a Range, or the text field holding the selection

    // Passwords, e-mail addresses, phone numbers and the like are never read.
    if (active?.tagName === 'INPUT' && !/^(text|search|url|button|submit|checkbox|radio)$/i.test(active.type)) return null;

    if (active && (active.tagName === 'TEXTAREA' || (active.tagName === 'INPUT' && /^(text|search|url)$/i.test(active.type)))) {
      try {
        raw = active.value.slice(active.selectionStart, active.selectionEnd);
      } catch {
        raw = '';
      }
      anchor = active;
    } else {
      const selection = getSelection();
      if (!selection || selection.isCollapsed || !selection.rangeCount) return null;
      raw = selection.toString();
      anchor = selection.getRangeAt(0).cloneRange();
    }

    const text = raw.replace(/[^\S\n]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
    if (!text) return null;
    const term = text.replace(/\s+/g, ' ').replace(EDGE_PUNCTUATION, '');
    if (!term) return null;

    const node = anchor instanceof Range ? anchor.commonAncestorContainer : anchor;
    const element = node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
    const pageLang = element?.closest('[lang]')?.getAttribute('lang') || document.documentElement.lang || '';

    return { text, term, anchor, pageLang, ...measure(anchor) };
  }

  /**
   * Where the selection is, in document coordinates: its bounding box plus its
   * first and last line boxes. Measured again on every reposition, since text
   * reflows when the window is resized.
   */
  function measure(anchor) {
    const rect = anchor.getBoundingClientRect();
    // Empty line boxes appear at line breaks and would skew positioning.
    const lines =
      anchor instanceof Range ? [...anchor.getClientRects()].filter((r) => r.width > 0 && r.height > 0) : [];
    return {
      rect: toDocument(rect),
      first: toDocument(lines[0] || rect),
      last: toDocument(lines[lines.length - 1] || rect),
    };
  }

  /** Viewport rect -> document coordinates, so the card stays put if the page scrolls. */
  function toDocument(r) {
    return {
      left: r.left + scrollX,
      right: r.right + scrollX,
      top: r.top + scrollY,
      bottom: r.bottom + scrollY,
      width: r.width,
      height: r.height,
    };
  }

  function isWordLike(term) {
    if (DENSE_SCRIPT.test(term)) return term.length <= 8;
    return term.split(' ').length <= 3 && term.length <= 40;
  }

  // ----------------------------------------------------------------- bubble

  let pending = null;

  function showBubble(info) {
    ensureHost();
    applyAppearance();
    hide();
    pending = info;
    const left = Math.min(info.last.right + 4, scrollX + innerWidth - 36);
    const top = info.last.bottom + 6;
    const bubble = h(
      'button',
      {
        class: 'bubble',
        title: t('openCard'),
        'aria-label': t('openCard'),
        style: `left:${Math.max(scrollX + 4, left)}px; top:${top}px;`,
        // mousedown would otherwise clear the page selection first.
        onmousedown: (event) => event.preventDefault(),
        onclick: () => openCard(pending),
      },
      icon('logo'),
    );
    wrap.append(bubble);
  }

  // ------------------------------------------------------------------- card

  /** State of the open card. `closed` lets late responses be ignored. */
  let current = null;

  function enabledTabs() {
    const flags = settings?.tabs || {};
    const tabs = TABS.filter((tab) => flags[tab] !== false);
    return tabs.length ? tabs : ['translation'];
  }

  function defaultTab(info, tabs) {
    if (isWordLike(info.term) && tabs.includes('dictionary')) return 'dictionary';
    if (tabs.includes('translation')) return 'translation';
    return tabs[0];
  }

  async function openCard(info) {
    if (!info) return;
    ensureHost();
    applyAppearance();
    hide();

    const tabs = enabledTabs();
    const state = {
      info,
      tabs,
      active: defaultTab(info, tabs),
      lang: '',
      results: {},
      autoFallback: true,
      closed: false,
      placement: null,
      els: {},
    };
    current = state;
    buildCard(state);

    try {
      const { lang } = await api.runtime.sendMessage({ type: 'detect', text: info.text, pageLang: info.pageLang });
      state.lang = lang || '';
    } catch {
      state.lang = '';
    }
    if (state.closed) return;
    renderMeta(state);
    activate(state, state.active);
  }

  function buildCard(state) {
    const { info } = state;
    const long = !isWordLike(info.term);
    const els = state.els;

    els.term = h('div', { class: long ? 'term long' : 'term', dir: 'auto' }, long ? info.text : info.term);
    els.meta = h('div', { class: 'meta' });
    els.tabs = h(
      'div',
      { class: 'tabs', role: 'tablist' },
      state.tabs.map((tab) =>
        h(
          'button',
          {
            class: 'tab',
            role: 'tab',
            'data-tab': tab,
            'aria-selected': String(tab === state.active),
            onclick: () => {
              state.autoFallback = false;
              activate(state, tab);
            },
          },
          t(TAB_LABEL[tab]),
        ),
      ),
    );
    els.body = h('div', { class: 'body', role: 'tabpanel' });
    els.source = h('span');
    els.foot = h(
      'div',
      { class: 'foot' },
      els.source,
      h('span', { class: 'spacer' }),
      h(
        'button',
        {
          class: 'icon-btn',
          title: t('settings'),
          'aria-label': t('settings'),
          onclick: () => api.runtime.sendMessage({ type: 'openOptions' }),
        },
        icon('gear'),
      ),
    );

    els.card = h(
      'div',
      { class: 'card', role: 'dialog', 'aria-label': `Polyglot: ${info.term}` },
      h(
        'div',
        { class: 'head' },
        h('div', { class: 'head-main' }, els.term, els.meta),
        h('button', { class: 'icon-btn', title: t('close'), 'aria-label': t('close'), onclick: hide }, icon('close')),
      ),
      state.tabs.length > 1 ? els.tabs : null,
      els.body,
      els.foot,
    );
    wrap.append(els.card);
    renderLoading(state);
    position(state);
  }

  function position(state) {
    const card = state.els.card;
    const { anchor } = state.info;
    const attached = anchor instanceof Range ? anchor.startContainer.isConnected : anchor?.isConnected;
    if (attached) {
      const fresh = measure(anchor);
      // A range whose text was removed measures as an empty box at 0,0: keep the old spot.
      if (fresh.rect.width || fresh.rect.height) Object.assign(state.info, fresh);
    }
    const { rect } = state.info;
    const width = card.offsetWidth;
    const height = card.offsetHeight;
    const margin = 8;

    if (!state.placement) {
      const below = scrollY + innerHeight - rect.bottom;
      const above = rect.top - scrollY;
      state.placement = below >= CARD_MAX_HEIGHT || below >= above ? 'below' : 'above';
    }

    // Centre on the line nearest the card: the last one below, the first one above.
    const line = state.placement === 'below' ? state.info.last : state.info.first;
    let left = line.left + line.width / 2 - width / 2;
    left = Math.max(scrollX + margin, Math.min(left, scrollX + innerWidth - width - margin));
    const top =
      state.placement === 'below' ? rect.bottom + margin : Math.max(scrollY + margin, rect.top - height - margin);

    card.style.left = `${left}px`;
    card.style.top = `${top}px`;
  }

  function renderMeta(state) {
    const meta = state.els.meta;
    meta.replaceChildren();
    if (!state.lang) return;
    meta.append(h('span', { class: 'badge', lang: uiLang }, languageName(state.lang)));
    if (state.info.term.length <= 200 && canSpeak(state.lang)) {
      meta.append(
        h(
          'button',
          {
            class: 'icon-btn',
            title: t('listen'),
            'aria-label': t('listen'),
            onclick: () => speak(isWordLike(state.info.term) ? state.info.term : state.info.text, state.lang),
          },
          icon('speaker'),
        ),
      );
    }
    state.els.term.setAttribute('lang', state.lang);
  }

  function setTabSelection(state) {
    for (const button of state.els.tabs.querySelectorAll('.tab')) {
      button.setAttribute('aria-selected', String(button.dataset.tab === state.active));
    }
  }

  async function activate(state, tab) {
    state.active = tab;
    setTabSelection(state);
    if (!state.results[tab]) {
      renderLoading(state);
      const text = tab === 'translation' ? state.info.text : state.info.term;
      let response;
      try {
        response = await api.runtime.sendMessage({ type: 'lookup', kind: tab, text, lang: state.lang });
      } catch {
        response = { ok: false, error: 'network' };
      }
      state.results[tab] = response || { ok: false, error: 'network' };
      if (state.closed || state.active !== tab) return;

      // Like a Kindle, fall back to a translation when the dictionary has nothing.
      if (!response?.ok && state.autoFallback && tab === 'dictionary' && state.tabs.includes('translation')) {
        state.autoFallback = false;
        activate(state, 'translation');
        return;
      }
    }
    state.autoFallback = false;
    render(state);
  }

  function renderLoading(state) {
    state.els.body.replaceChildren(h('div', { class: 'skeleton', 'aria-busy': 'true' }, h('i'), h('i'), h('i')));
    state.els.source.replaceChildren();
  }

  function render(state) {
    const result = state.results[state.active];
    const body = state.els.body;
    body.scrollTop = 0;
    if (!result.ok) {
      body.replaceChildren(renderError(state, result.error));
      state.els.source.replaceChildren();
    } else if (state.active === 'dictionary') {
      renderDictionary(state, result.data);
    } else if (state.active === 'wikipedia') {
      renderWikipedia(state, result.data);
    } else {
      renderTranslation(state, result.data);
    }
    position(state);
  }

  function sourceLink(label, url) {
    return h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, label);
  }

  function renderDictionary(state, data) {
    const entries = data.entries.slice(0, MAX_ENTRIES);
    const showLanguage = new Set(entries.map((e) => e.langCode)).size > 1 || entries[0]?.langCode !== state.lang;
    // Wiktionary names languages in English; 'other' groups codes it has no section key for.
    const entryLanguage = (entry) => (entry.langCode !== 'other' && languageName(entry.langCode)) || entry.language;
    const more =
      data.entries.length > MAX_ENTRIES
        ? h('div', { class: 'more' }, t('moreEntries', String(data.entries.length - MAX_ENTRIES)))
        : '';
    state.els.body.replaceChildren(
      ...entries.map((entry) =>
        h(
          'div',
          { class: 'entry' },
          h('div', { class: 'pos' }, h('b', {}, entry.partOfSpeech), showLanguage ? ` · ${entryLanguage(entry)}` : ''),
          h(
            'ol',
            { class: 'defs', lang: 'en' },
            entry.definitions.slice(0, MAX_DEFS_PER_ENTRY).map((def) =>
              h(
                'li',
                {},
                def.text,
                def.examples[0] ? h('div', { class: 'example', lang: entry.langCode, dir: 'auto' }, def.examples[0]) : null,
              ),
            ),
          ),
        ),
      ),
      more,
    );
    state.els.source.replaceChildren(sourceLink('Wiktionary ↗', data.url));
  }

  function renderWikipedia(state, data) {
    const thumb = data.thumbnail
      ? h('img', { class: 'wiki-thumb', src: data.thumbnail, alt: '', referrerpolicy: 'no-referrer', onerror: (e) => e.target.remove() })
      : null;
    state.els.body.replaceChildren(
      h(
        'div',
        { lang: data.lang, dir: data.dir },
        thumb,
        h('div', { class: 'wiki-title' }, data.title),
        data.description ? h('div', { class: 'wiki-desc' }, data.description) : null,
        data.extract ? h('p', { class: 'wiki-extract' }, data.extract) : null,
        data.disambiguation ? h('div', { class: 'note' }, t('disambiguation')) : null,
      ),
    );
    state.els.source.replaceChildren(sourceLink(`${t('readOn', t('tabWikipedia'))} ↗`, data.url));
  }

  function renderTranslation(state, data) {
    const copyButton = h(
      'button',
      {
        class: 'icon-btn',
        title: t('copy'),
        'aria-label': t('copy'),
        onclick: async () => {
          try {
            await navigator.clipboard.writeText(data.text);
            copyButton.replaceChildren(icon('check'));
            setTimeout(() => copyButton.replaceChildren(icon('copy')), 1200);
          } catch {
            /* clipboard blocked by the page */
          }
        },
      },
      icon('copy'),
    );
    state.els.body.replaceChildren(
      h('div', { class: 'translation', lang: data.to, dir: 'auto' }, data.text),
      h(
        'div',
        { class: 'tr-meta' },
        h('span', {}, `${languageName(data.from || state.lang) || '?'} → ${languageName(data.to)}`),
        h('span', { class: 'spacer' }),
        canSpeak(data.to)
          ? h('button', { class: 'icon-btn', title: t('listen'), 'aria-label': t('listen'), onclick: () => speak(data.text, data.to) }, icon('speaker'))
          : null,
        copyButton,
      ),
    );
    state.els.source.replaceChildren(t('translatedBy', data.provider));
  }

  const ERROR_MESSAGES = {
    not_found: { dictionary: 'noDefinition', wikipedia: 'noArticle', translation: 'translationFailed' },
    quota: 'quotaError',
    too_long: 'tooLong',
    unsupported: 'unsupportedLanguage',
  };

  function renderError(state, code) {
    const entry = ERROR_MESSAGES[code];
    const key = typeof entry === 'object' ? entry[state.active] : entry || 'networkError';
    const others = state.tabs.filter((tab) => tab !== state.active);
    return h(
      'div',
      { class: 'empty' },
      h('p', {}, t(key)),
      others.length
        ? h(
            'div',
            { class: 'chips' },
            others.map((tab) => h('button', { class: 'chip', onclick: () => activate(state, tab) }, t(TAB_LABEL[tab]))),
          )
        : null,
    );
  }

  // ----------------------------------------------------------------- speech

  function voiceFor(lang) {
    if (!('speechSynthesis' in globalThis)) return null;
    const base = lang.toLowerCase().split('-')[0];
    const voices = speechSynthesis.getVoices();
    return (
      voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().split(/[-_]/)[0] === base) ||
      null
    );
  }

  function canSpeak(lang) {
    if (!lang || !('speechSynthesis' in globalThis)) return false;
    // Voice lists load lazily in Chromium: an empty list means "not known yet".
    return speechSynthesis.getVoices().length === 0 || !!voiceFor(lang);
  }

  function speak(text, lang) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    const voice = voiceFor(lang);
    if (voice) utterance.voice = voice;
    speechSynthesis.cancel();
    speechSynthesis.speak(utterance);
  }

  if ('speechSynthesis' in globalThis) speechSynthesis.getVoices();

  // ----------------------------------------------------------------- events

  function fromOurUi(event) {
    return !!host && event.composedPath().includes(host);
  }

  function modifierHeld(event) {
    const key = settings?.modifierKey || 'alt';
    return !!event[`${key}Key`];
  }

  document.addEventListener(
    'mousedown',
    (event) => {
      if (!fromOurUi(event)) hide();
    },
    true,
  );

  document.addEventListener(
    'mouseup',
    (event) => {
      if (event.button !== 0 || fromOurUi(event) || !isActiveHere()) return;
      // Let the browser finish updating the selection first.
      setTimeout(() => {
        const info = readSelection();
        if (!info || info.text.length > (settings.maxChars || 1000)) return;
        if (settings.trigger === 'auto') openCard(info);
        else if (settings.trigger === 'modifier') {
          if (modifierHeld(event)) openCard(info);
        } else showBubble(info);
      }, 10);
    },
    true,
  );

  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && wrap?.childElementCount) hide();
    },
    true,
  );

  // Keep an open card in view when the window changes size. A bubble is dropped
  // only when the width changes (text reflows); mobile browsers change the
  // height whenever the address bar slides in or out.
  let lastWidth = innerWidth;
  addEventListener('resize', () => {
    if (current) position(current);
    else if (innerWidth !== lastWidth) hide();
    lastWidth = innerWidth;
  });

  // Context menu and keyboard shortcut, relayed by the background worker.
  api.runtime.onMessage.addListener((message) => {
    if (message?.type !== 'lookup-selection') return;
    let info = readSelection();
    if (!info && message.text) {
      const text = message.text.trim();
      const x = scrollX + innerWidth / 2;
      const y = scrollY + 80;
      const center = { left: x, right: x, top: y, bottom: y, width: 0, height: 0 };
      info = {
        text,
        term: text.replace(EDGE_PUNCTUATION, '') || text,
        rect: center,
        first: center,
        last: center,
        pageLang: document.documentElement.lang || '',
      };
    }
    if (info) openCard(info);
  });
})();
