import { getSettings, resetSettings, saveSettings } from '../shared/settings.js';
import { LANGUAGES, languageName } from '../shared/languages.js';
import { localizePage, t, uiLanguage } from '../shared/i18n.js';

const api = globalThis.browser ?? globalThis.chrome;
const fields = [...document.querySelectorAll('[data-setting]')];

let settings = await getSettings();

function getPath(object, path) {
  return path.split('.').reduce((value, key) => value?.[key], object);
}

/** Turns "https://www.example.com/page" into "www.example.com". */
function toHostname(line) {
  const value = line.trim().toLowerCase();
  if (!value) return '';
  try {
    return new URL(value.includes('://') ? value : `https://${value}`).hostname;
  } catch {
    return '';
  }
}

function fillLanguageSelects() {
  const ui = uiLanguage();
  const options = LANGUAGES.map((code) => ({ code, name: languageName(code, ui) })).sort((a, b) =>
    a.name.localeCompare(b.name, ui),
  );
  for (const select of document.querySelectorAll('select[data-languages]')) {
    const current = getPath(settings, select.dataset.setting);
    const list = options.some((o) => o.code === current)
      ? options
      : [{ code: current, name: languageName(current, ui) }, ...options];
    select.replaceChildren(...list.map(({ code, name }) => new Option(`${name} (${code})`, code)));
  }
}

function showValues() {
  for (const field of fields) {
    const value = getPath(settings, field.dataset.setting);
    if (field.type === 'checkbox') field.checked = !!value;
    else if (field.type === 'radio') field.checked = field.value === value;
    else if (Array.isArray(value)) field.value = value.join('\n');
    else field.value = value ?? '';
  }
  updateVisibility();
}

function updateVisibility() {
  for (const el of document.querySelectorAll('[data-show-when]')) {
    const [key, expected] = el.dataset.showWhen.split('=');
    el.hidden = getPath(settings, key) !== expected;
  }
}

function readField(field) {
  if (field.type === 'checkbox') return field.checked;
  if (field.dataset.setting === 'disabledSites') {
    return [...new Set(field.value.split('\n').map(toHostname).filter(Boolean))];
  }
  return field.value.trim();
}

let toastTimer;
function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1400);
}

async function onChange(event) {
  const field = event.target;
  if (field.type === 'radio' && !field.checked) return;
  const path = field.dataset.setting;
  const value = readField(field);
  const [top, nested] = path.split('.');
  const patch = nested ? { [top]: { ...settings[top], [nested]: value } } : { [top]: value };
  settings = { ...settings, ...patch };
  await saveSettings(patch);
  if (path === 'disabledSites') field.value = value.join('\n');
  updateVisibility();
  toast(t('saved'));
}

for (const field of fields) field.addEventListener('change', onChange);

document.getElementById('grant-libre').addEventListener('click', async () => {
  let origin;
  try {
    origin = new URL(settings.libreTranslateUrl).origin;
  } catch {
    toast(t('optLibreUrlInvalid'));
    return;
  }
  // Must run synchronously inside the click: Firefox drops the user gesture after an await.
  const granted = await api.permissions.request({ origins: [`${origin}/*`] });
  toast(granted ? t('permissionGranted') : t('permissionDenied'));
});

document.getElementById('reset').addEventListener('click', async () => {
  if (!confirm(t('resetConfirm'))) return;
  await resetSettings();
  settings = await getSettings();
  fillLanguageSelects();
  showValues();
  toast(t('saved'));
});

localizePage();
fillLanguageSelects();
showValues();
