// Styles for the in-page card. They live inside a closed shadow root, so page
// CSS cannot leak in and these rules cannot leak out.
// Loaded as a classic content script before content.js.

globalThis.__polyglotCss = `
:host { all: initial; }

* { box-sizing: border-box; }

.wrap {
  --bg: #ffffff;
  --fg: #1d1f23;
  --muted: #646a73;
  --faint: #8b9098;
  --border: #e4e2dd;
  --rule: #efede8;
  --accent: #4b48a8;
  --accent-fg: #ffffff;
  --tab-bg: #f3f2ee;
  --tab-active: #ffffff;
  --skeleton: #eceae4;
  --shadow: 0 12px 32px rgba(20, 20, 30, 0.16), 0 2px 6px rgba(20, 20, 30, 0.08);
  --serif: 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, 'Noto Serif', 'Times New Roman', serif;
  --sans: system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', 'Helvetica Neue', Arial, sans-serif;
  font-family: var(--sans);
  font-size: 14.5px;
  line-height: 1.5;
  color: var(--fg);
  -webkit-font-smoothing: antialiased;
}
.wrap[data-size='small'] { font-size: 13px; }
.wrap[data-size='large'] { font-size: 16.5px; }

.wrap[data-theme='sepia'] {
  --bg: #f7f0e1;
  --fg: #3a2e20;
  --muted: #76664f;
  --faint: #998a72;
  --border: #e3d6bb;
  --rule: #ebe0c9;
  --accent: #8a5426;
  --tab-bg: #efe5cf;
  --tab-active: #fbf6ea;
  --skeleton: #eadfc6;
}
.wrap[data-theme='dark'] {
  --bg: #1f2024;
  --fg: #e9e7e3;
  --muted: #a3a6ad;
  --faint: #7f838b;
  --border: #34363c;
  --rule: #2c2e33;
  --accent: #a9a6ff;
  --accent-fg: #17171c;
  --tab-bg: #2a2c31;
  --tab-active: #3a3c43;
  --skeleton: #2f3136;
  --shadow: 0 12px 32px rgba(0, 0, 0, 0.5), 0 2px 6px rgba(0, 0, 0, 0.3);
}

button {
  font: inherit;
  color: inherit;
  background: none;
  border: 0;
  margin: 0;
  padding: 0;
  cursor: pointer;
}
button:focus-visible, a:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: 6px;
}

/* Small button shown next to a selection (trigger mode "icon"). */
.bubble {
  position: absolute;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--accent);
  color: var(--accent-fg);
  box-shadow: var(--shadow);
  animation: pop 0.12s ease-out;
}
.bubble svg { width: 16px; height: 16px; }
.bubble:hover { filter: brightness(1.1); }

.card {
  position: absolute;
  width: min(380px, calc(100vw - 16px));
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 12px;
  box-shadow: var(--shadow);
  overflow: hidden;
  animation: pop 0.14s ease-out;
  text-align: start;
}

@keyframes pop {
  from { opacity: 0; transform: translateY(4px) scale(0.98); }
  to { opacity: 1; transform: none; }
}
@media (prefers-reduced-motion: reduce) {
  .bubble, .card { animation: none; }
}

.head {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 14px 12px 8px 16px;
}
.head-main { flex: 1; min-width: 0; }
.term {
  font-family: var(--serif);
  font-size: 1.45em;
  font-weight: 600;
  line-height: 1.2;
  overflow-wrap: anywhere;
}
.term.long {
  font-size: 1.05em;
  font-weight: 500;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
  min-height: 22px;
  color: var(--muted);
  font-size: 0.82em;
}
.badge {
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--tab-bg);
  color: var(--muted);
  white-space: nowrap;
}
.icon-btn {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  display: inline-grid;
  place-items: center;
  color: var(--muted);
  flex: none;
}
.icon-btn:hover { background: var(--tab-bg); color: var(--fg); }
.icon-btn svg { width: 16px; height: 16px; }
.meta .icon-btn { width: 24px; height: 24px; }

.tabs {
  display: flex;
  gap: 2px;
  margin: 2px 12px 0;
  padding: 3px;
  background: var(--tab-bg);
  border-radius: 9px;
}
.tab {
  flex: 1;
  padding: 4px 6px;
  border-radius: 7px;
  font-size: 0.84em;
  font-weight: 500;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tab:hover { color: var(--fg); }
.tab[aria-selected='true'] {
  background: var(--tab-active);
  color: var(--fg);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.body {
  max-height: 260px;
  overflow-y: auto;
  padding: 12px 16px 14px;
  overscroll-behavior: contain;
}

/* Dictionary */
.entry + .entry { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--rule); }
.pos { font-size: 0.82em; color: var(--muted); margin-bottom: 4px; }
.pos b { color: var(--fg); font-weight: 600; font-style: italic; font-family: var(--serif); font-size: 1.12em; }
.defs { margin: 0; padding-inline-start: 1.3em; font-family: var(--serif); }
.defs li { margin: 3px 0; padding-inline-start: 2px; }
.defs li::marker { color: var(--faint); font-size: 0.9em; }
.example { color: var(--muted); font-style: italic; margin-top: 2px; font-size: 0.94em; }
.more { margin-top: 10px; font-size: 0.84em; color: var(--muted); }

/* Wikipedia */
.wiki-title { font-family: var(--serif); font-weight: 600; font-size: 1.1em; }
.wiki-desc { color: var(--muted); font-size: 0.86em; margin-top: 1px; }
.wiki-thumb {
  float: right;
  width: 72px;
  height: 72px;
  object-fit: cover;
  border-radius: 8px;
  margin: 2px 0 6px 12px;
  background: var(--tab-bg);
}
.card[dir='rtl'] .wiki-thumb { float: left; margin: 2px 12px 6px 0; }
.wiki-extract { font-family: var(--serif); margin: 8px 0 0; }
.note { color: var(--muted); font-size: 0.84em; margin-top: 8px; }

/* Translation */
.translation { font-family: var(--serif); font-size: 1.12em; white-space: pre-wrap; overflow-wrap: anywhere; }
.tr-meta { display: flex; align-items: center; gap: 6px; margin-top: 10px; color: var(--muted); font-size: 0.82em; }
.tr-meta .spacer { flex: 1; }

/* States */
.skeleton { display: grid; gap: 8px; padding: 2px 0; }
.skeleton i {
  display: block;
  height: 11px;
  border-radius: 6px;
  background: linear-gradient(90deg, var(--skeleton), var(--tab-bg), var(--skeleton));
  background-size: 200% 100%;
  animation: shimmer 1.1s linear infinite;
}
.skeleton i:nth-child(2) { width: 88%; }
.skeleton i:nth-child(3) { width: 64%; }
@keyframes shimmer { to { background-position: -200% 0; } }

.empty { color: var(--muted); text-align: center; padding: 8px 4px 4px; }
.empty p { margin: 0 0 10px; }
.chips { display: flex; gap: 6px; justify-content: center; flex-wrap: wrap; }
.chip {
  padding: 4px 12px;
  border-radius: 999px;
  border: 1px solid var(--border);
  font-size: 0.84em;
  color: var(--fg);
}
.chip:hover { border-color: var(--accent); color: var(--accent); }

.foot {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px 6px 16px;
  border-top: 1px solid var(--rule);
  font-size: 0.8em;
  color: var(--faint);
}
.foot .spacer { flex: 1; }
.foot a { color: var(--muted); text-decoration: none; }
.foot a:hover { color: var(--accent); text-decoration: underline; }
.foot .icon-btn { width: 26px; height: 26px; }
`;
