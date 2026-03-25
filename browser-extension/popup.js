const STORAGE_KEYS = {
  consentedDomains: 'consentedDomains',
  backendBaseUrl: 'backendBaseUrl',
  sessionToken: 'sessionToken',
  pendingEvents: 'pendingEvents'
};

const domainLabel = document.getElementById('domain-label');
const toggleDomainButton = document.getElementById('toggle-domain');
const backendUrlInput = document.getElementById('backend-url');
const sessionTokenInput = document.getElementById('session-token');
const saveSettingsButton = document.getElementById('save-settings');
const statusLabel = document.getElementById('status');
const domainList = document.getElementById('domain-list');

function getStorage(keys) {
  return new Promise((resolve) => chrome.storage.local.get(keys, resolve));
}

function setStorage(values) {
  return new Promise((resolve) => chrome.storage.local.set(values, resolve));
}

async function getCurrentTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0] || null;
}

function hostnameFromTab(tab) {
  try {
    return new URL(tab.url).hostname.toLowerCase();
  } catch {
    return '';
  }
}

function isSecureBackendUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    const localHost = parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost';
    return localHost || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function renderDomainList(domains) {
  domainList.innerHTML = '';
  domains.forEach((domain) => {
    const item = document.createElement('li');
    item.textContent = domain;
    domainList.appendChild(item);
  });
}

async function refresh() {
  const [tab, storage] = await Promise.all([
    getCurrentTab(),
    getStorage([STORAGE_KEYS.consentedDomains, STORAGE_KEYS.backendBaseUrl, STORAGE_KEYS.sessionToken, STORAGE_KEYS.pendingEvents])
  ]);
  const hostname = tab ? hostnameFromTab(tab) : '';
  const consentedDomains = storage[STORAGE_KEYS.consentedDomains] || [];
  const pendingEvents = storage[STORAGE_KEYS.pendingEvents] || [];
  domainLabel.textContent = hostname ? `Current domain: ${hostname}` : 'Current domain: unavailable';
  toggleDomainButton.textContent = consentedDomains.includes(hostname) ? 'Disable capture for this domain' : 'Enable capture for this domain';
  backendUrlInput.value = storage[STORAGE_KEYS.backendBaseUrl] || 'http://127.0.0.1:8000';
  sessionTokenInput.value = storage[STORAGE_KEYS.sessionToken] || '';
  const backendUrl = backendUrlInput.value;
  const securityNote = isSecureBackendUrl(backendUrl) ? '' : ' Use HTTPS for non-local backends.';
  statusLabel.textContent = `${pendingEvents.length} pending event(s) queued locally.${securityNote}`;
  renderDomainList(consentedDomains);
}

toggleDomainButton.addEventListener('click', async () => {
  const tab = await getCurrentTab();
  if (!tab) return;
  const hostname = hostnameFromTab(tab);
  if (!hostname) return;
  const storage = await getStorage([STORAGE_KEYS.consentedDomains]);
  const consentedDomains = storage[STORAGE_KEYS.consentedDomains] || [];
  const nextDomains = consentedDomains.includes(hostname) ? consentedDomains.filter((domain) => domain !== hostname) : [...consentedDomains, hostname];
  await setStorage({ [STORAGE_KEYS.consentedDomains]: nextDomains });
  await refresh();
});

saveSettingsButton.addEventListener('click', async () => {
  await setStorage({
    [STORAGE_KEYS.backendBaseUrl]: backendUrlInput.value.trim() || 'http://127.0.0.1:8000',
    [STORAGE_KEYS.sessionToken]: sessionTokenInput.value.trim()
  });
  statusLabel.textContent = 'Settings saved.';
  await refresh();
});

void refresh();
