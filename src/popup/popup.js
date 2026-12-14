import { getSettings, saveSettings } from '../shared/settings.js';
import { localizePage, t } from '../shared/i18n.js';

const api = globalThis.browser ?? globalThis.chrome;

const enabledBox = document.getElementById('enabled');
const siteBox = document.getElementById('site-enabled');
const siteLabel = document.getElementById('site');

localizePage();

let settings = await getSettings();
const [tab] = await api.tabs.query({ active: true, currentWindow: true });

// activeTab grants the URL of the current tab while the popup is open.
let hostname = '';
try {
  const url = new URL(tab?.url || '');
  if (['http:', 'https:'].includes(url.protocol)) hostname = url.hostname;
} catch {
  hostname = '';
}

/** Same rule as the content script: a listed domain also covers its subdomains. */
const coversHost = (site) => hostname === site || hostname.endsWith(`.${site}`);

function render() {
  enabledBox.checked = settings.enabled;
  siteLabel.textContent = hostname || t('popupUnavailablePage');
  siteBox.disabled = !hostname || !settings.enabled;
  siteBox.checked = !!hostname && !settings.disabledSites.some(coversHost);
}

enabledBox.addEventListener('change', async () => {
  settings.enabled = enabledBox.checked;
  await saveSettings({ enabled: settings.enabled });
  render();
});

siteBox.addEventListener('change', async () => {
  const others = settings.disabledSites.filter((site) => !coversHost(site));
  settings.disabledSites = siteBox.checked ? others : [...others, hostname];
  await saveSettings({ disabledSites: settings.disabledSites });
  render();
});

document.getElementById('open-options').addEventListener('click', async () => {
  await api.runtime.openOptionsPage();
  window.close();
});

render();
