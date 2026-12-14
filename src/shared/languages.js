// Language codes and helpers shared by the background worker and the
// extension pages. Display names are never hardcoded: they come from
// Intl.DisplayNames, so every language is named in the user's own UI language.

/**
 * Languages offered as translation targets in the settings page.
 * Regional variants are kept where they matter for translation output.
 */
export const LANGUAGES = [
  'af', 'sq', 'am', 'ar', 'hy', 'as', 'ay', 'az', 'bm', 'eu', 'be', 'bn',
  'bho', 'bs', 'bg', 'my', 'ca', 'ceb', 'ny', 'zh-CN', 'zh-TW', 'co', 'hr',
  'cs', 'da', 'dv', 'nl', 'en', 'eo', 'et', 'ee', 'fo', 'fil', 'fi', 'fr',
  'fy', 'gl', 'ka', 'de', 'el', 'gn', 'gu', 'ht', 'ha', 'haw', 'he', 'hi',
  'hmn', 'hu', 'is', 'ig', 'ilo', 'id', 'ga', 'it', 'ja', 'jv', 'kn', 'kk',
  'km', 'rw', 'ko', 'ku', 'ky', 'lo', 'la', 'lv', 'ln', 'lt', 'lg', 'lb',
  'mk', 'mai', 'mg', 'ms', 'ml', 'mt', 'mi', 'mr', 'mn', 'ne', 'nb', 'oc',
  'or', 'om', 'ps', 'fa', 'pl', 'pt-BR', 'pt-PT', 'pa', 'qu', 'ro', 'ru',
  'sm', 'sa', 'gd', 'sr', 'st', 'sn', 'sd', 'si', 'sk', 'sl', 'so', 'es',
  'su', 'sw', 'sv', 'tg', 'ta', 'tt', 'te', 'th', 'ti', 'ts', 'tr', 'tk',
  'uk', 'ur', 'ug', 'uz', 'vi', 'cy', 'xh', 'yi', 'yo', 'zu',
];

// Legacy or alternative codes some detectors still emit.
const ALIASES = {
  iw: 'he',
  in: 'id',
  ji: 'yi',
  jw: 'jv',
  tl: 'fil',
  no: 'nb',
  mo: 'ro',
};

/** Lowercased primary subtag with legacy aliases resolved: "pt-BR" -> "pt". */
export function baseLang(code) {
  if (!code) return '';
  const base = String(code).trim().replace('_', '-').split('-')[0].toLowerCase();
  return ALIASES[base] || base;
}

/** Canonical BCP-47 casing: "pt_br" -> "pt-BR", "zh-hant" -> "zh-Hant". */
export function normalizeLang(code) {
  if (!code) return '';
  const parts = String(code).trim().replace('_', '-').split('-');
  const base = ALIASES[parts[0].toLowerCase()] || parts[0].toLowerCase();
  const rest = parts.slice(1).map((p) =>
    p.length === 4 ? p[0].toUpperCase() + p.slice(1).toLowerCase() : p.toUpperCase(),
  );
  return [base, ...rest].join('-');
}

export function sameLanguage(a, b) {
  return !!a && !!b && baseLang(a) === baseLang(b);
}

/** Wikipedia subdomains that differ from the ISO code. */
const WIKIPEDIA_SUBDOMAIN = {
  nb: 'no',
  fil: 'tl',
  yue: 'zh-yue',
  lzh: 'zh-classical',
  nan: 'zh-min-nan',
};

export function wikipediaSubdomain(code) {
  const base = baseLang(code);
  return WIKIPEDIA_SUBDOMAIN[base] || base;
}

/** Name of a language in the given UI language, e.g. ("ja", "pt-BR") -> "japonês". */
export function languageName(code, uiLang) {
  if (!code) return '';
  try {
    const names = new Intl.DisplayNames([uiLang || 'en'], { type: 'language' });
    const name = names.of(normalizeLang(code));
    return name ? name[0].toLocaleUpperCase(uiLang) + name.slice(1) : code;
  } catch {
    return code;
  }
}
