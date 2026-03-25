const DEFAULT_BACKEND = 'http://127.0.0.1:8000';
const STORAGE_KEYS = {
  consentedDomains: 'consentedDomains',
  backendBaseUrl: 'backendBaseUrl',
  pendingEvents: 'pendingEvents',
  sessionToken: 'sessionToken',
  activeTabs: 'activeTabs'
};

function getStorage(keys) {
  return new Promise((resolve) => chrome.storage.local.get(keys, resolve));
}

function setStorage(values) {
  return new Promise((resolve) => chrome.storage.local.set(values, resolve));
}

function normalizeHostname(rawUrl) {
  try {
    return new URL(rawUrl).hostname.toLowerCase();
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

function inferTopicTags(url, title, hostname) {
  const searchable = `${url} ${title} ${hostname}`.toLowerCase();
  const groups = {
    startup: ['startup', 'funding', 'vc', 'founder', 'saas'],
    markets: ['market', 'stocks', 'earnings', 'ipo', 'equity'],
    policy: ['budget', 'policy', 'regulation', 'tax', 'government'],
    ai: ['ai', 'chip', 'semiconductor', 'model', 'infrastructure'],
    consumer: ['inflation', 'retail', 'fmcg', 'consumption', 'demand'],
    mobility: ['ev', 'battery', 'mobility', 'vehicle', 'charging']
  };
  return Object.entries(groups)
    .filter(([, keywords]) => keywords.some((keyword) => searchable.includes(keyword)))
    .map(([label]) => label)
    .slice(0, 8);
}

async function isConsented(hostname) {
  if (!hostname) return false;
  const data = await getStorage([STORAGE_KEYS.consentedDomains]);
  const consentedDomains = data[STORAGE_KEYS.consentedDomains] || [];
  return consentedDomains.includes(hostname);
}

async function queuePending(payload) {
  const data = await getStorage([STORAGE_KEYS.pendingEvents]);
  const pendingEvents = data[STORAGE_KEYS.pendingEvents] || [];
  pendingEvents.push(payload);
  await setStorage({ [STORAGE_KEYS.pendingEvents]: pendingEvents.slice(-100) });
}

async function sendPayload(payload) {
  const data = await getStorage([STORAGE_KEYS.backendBaseUrl, STORAGE_KEYS.sessionToken]);
  const backendBaseUrl = data[STORAGE_KEYS.backendBaseUrl] || DEFAULT_BACKEND;
  const sessionToken = data[STORAGE_KEYS.sessionToken] || '';
  if (!isSecureBackendUrl(backendBaseUrl)) {
    await queuePending(payload);
    return;
  }
  const headers = { 'Content-Type': 'application/json' };
  if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
  try {
    const response = await fetch(`${backendBaseUrl}/telemetry/browser`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
  } catch {
    await queuePending(payload);
  }
}

async function flushPending() {
  const data = await getStorage([STORAGE_KEYS.pendingEvents]);
  const pendingEvents = data[STORAGE_KEYS.pendingEvents] || [];
  if (!pendingEvents.length) return;
  await setStorage({ [STORAGE_KEYS.pendingEvents]: [] });
  for (const payload of pendingEvents) {
    await sendPayload(payload);
  }
}

async function emitBrowserEvent(tab, eventType, dwellSeconds = 0) {
  if (!tab?.url || !tab?.title) return;
  const hostname = normalizeHostname(tab.url);
  if (!(await isConsented(hostname))) return;
  await sendPayload({
    url: tab.url,
    title: tab.title,
    hostname,
    timestamp: new Date().toISOString(),
    event_type: eventType,
    dwell_seconds: Math.max(0, Math.round(dwellSeconds)),
    referrer_host: null,
    topic_tags: inferTopicTags(tab.url, tab.title, hostname),
    extension_version: chrome.runtime.getManifest().version,
    session_id: `browser-${hostname}`
  });
}

async function rememberActiveTab(tabId) {
  const data = await getStorage([STORAGE_KEYS.activeTabs]);
  const activeTabs = data[STORAGE_KEYS.activeTabs] || {};
  activeTabs[String(tabId)] = Date.now();
  await setStorage({ [STORAGE_KEYS.activeTabs]: activeTabs });
}

async function consumeDwell(tabId) {
  const data = await getStorage([STORAGE_KEYS.activeTabs]);
  const activeTabs = data[STORAGE_KEYS.activeTabs] || {};
  const startedAt = activeTabs[String(tabId)];
  delete activeTabs[String(tabId)];
  await setStorage({ [STORAGE_KEYS.activeTabs]: activeTabs });
  return startedAt ? (Date.now() - startedAt) / 1000 : 0;
}

chrome.runtime.onInstalled.addListener(async () => {
  await setStorage({
    [STORAGE_KEYS.consentedDomains]: [],
    [STORAGE_KEYS.backendBaseUrl]: DEFAULT_BACKEND
  });
  await flushPending();
});

chrome.tabs.onActivated.addListener(async ({ tabId, previousTabId }) => {
  if (previousTabId) {
    const previous = await chrome.tabs.get(previousTabId).catch(() => null);
    const dwellSeconds = await consumeDwell(previousTabId);
    if (previous) await emitBrowserEvent(previous, 'tab_deactivated', dwellSeconds);
  }
  const current = await chrome.tabs.get(tabId).catch(() => null);
  if (current) {
    await rememberActiveTab(tabId);
    await emitBrowserEvent(current, 'tab_activated', 0);
  }
  await flushPending();
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url?.startsWith('http')) {
    await rememberActiveTab(tabId);
    await emitBrowserEvent(tab, 'page_view', 0);
    await flushPending();
  }
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  const dwellSeconds = await consumeDwell(tabId);
  await sendPayload({
    url: `tab://${tabId}`,
    title: 'Closed tab',
    hostname: 'local-tab',
    timestamp: new Date().toISOString(),
    event_type: 'tab_closed',
    dwell_seconds: Math.max(0, Math.round(dwellSeconds)),
    referrer_host: null,
    topic_tags: [],
    extension_version: chrome.runtime.getManifest().version,
    session_id: `browser-tab-${tabId}`
  });
});
