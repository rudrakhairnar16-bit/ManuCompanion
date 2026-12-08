'use strict';

/**
 * Manu Companion Popup Script
 */

const backendStatusEl = document.getElementById('backend-status');
const modelNameEl = document.getElementById('model-name');
const extensionIdEl = document.getElementById('extension-id');
const openSettingsBtn = document.getElementById('open-settings');
const openChatBtn = document.getElementById('open-chat');
const toggleSiteBtn = document.getElementById('toggle-site');
const togglePowerBtn = document.getElementById('toggle-power-btn');
const toggleEnabledInput = document.getElementById('toggle-enabled');
const powerStateLabel = document.getElementById('power-state-label');
const popupHintEl = document.getElementById('popup-hint');

let currentHostname = null;
let currentSettings = {};

function updatePowerUI() {
  const isEnabled = currentSettings.enabled !== false;
  toggleEnabledInput.checked = isEnabled;
  powerStateLabel.textContent = isEnabled ? 'Active on webpages' : 'Paused (Turned off)';
  if (togglePowerBtn) {
    togglePowerBtn.textContent = isEnabled ? 'Turn Manu OFF' : 'Turn Manu ON';
  }

  const disabledSites = Array.isArray(currentSettings.disabledSites) ? currentSettings.disabledSites : [];
  if (currentHostname) {
    const siteHidden = disabledSites.includes(currentHostname);
    toggleSiteBtn.textContent = siteHidden
      ? `Show on ${currentHostname}`
      : `Hide on ${currentHostname}`;
    toggleSiteBtn.disabled = false;
  } else {
    toggleSiteBtn.textContent = 'Unavailable on this page';
    toggleSiteBtn.disabled = true;
  }
}

chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const activeUrl = tabs?.[0]?.url || '';
  try {
    const parsed = new URL(activeUrl);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      currentHostname = parsed.hostname;
    }
  } catch (_err) {
    currentHostname = null;
  }
  updatePowerUI();
});

chrome.runtime.sendMessage({ type: 'GET_EXTENSION_ID' }, (response) => {
  if (response && response.success) {
    extensionIdEl.textContent = response.extensionId;
  }
});

chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (response) => {
  if (response && response.success) {
    currentSettings = response.settings || {};
    modelNameEl.textContent = currentSettings.xaiModel || 'Backend Default';
    updatePowerUI();
  }
});

chrome.runtime.sendMessage({ type: 'CHECK_HEALTH' }, (response) => {
  if (chrome.runtime.lastError || !response) {
    backendStatusEl.textContent = 'Offline';
    backendStatusEl.className = 'status-value error';
    return;
  }

  if (response.success) {
    const configured = Boolean(response.data?.xai?.configured);
    if (!modelNameEl.textContent || modelNameEl.textContent === 'Backend Default' || modelNameEl.textContent === '...') {
      modelNameEl.textContent = response.data?.xai?.model || 'Auto';
    }
    backendStatusEl.textContent = configured ? 'Online (Ready)' : 'Online (No API Key)';
    backendStatusEl.className = 'status-value ' + (configured ? 'ok' : 'warn');
  } else {
    backendStatusEl.textContent = response.status ? `Error (${response.status})` : 'Offline';
    backendStatusEl.className = 'status-value error';
  }
});

function setGlobalEnabled(nextEnabled) {
  chrome.runtime.sendMessage(
    { type: 'UPDATE_SETTINGS', data: { enabled: nextEnabled } },
    (res) => {
      if (res && res.success) {
        currentSettings = res.settings;
        updatePowerUI();
      }
    }
  );
}

toggleEnabledInput.addEventListener('change', () => {
  setGlobalEnabled(toggleEnabledInput.checked);
});

if (togglePowerBtn) {
  togglePowerBtn.addEventListener('click', () => {
    const isEnabled = currentSettings.enabled !== false;
    setGlobalEnabled(!isEnabled);
  });
}

toggleSiteBtn.addEventListener('click', () => {
  if (!currentHostname) return;
  const disabledSites = Array.isArray(currentSettings.disabledSites)
    ? [...currentSettings.disabledSites]
    : [];
  const idx = disabledSites.indexOf(currentHostname);
  if (idx === -1) {
    disabledSites.push(currentHostname);
  } else {
    disabledSites.splice(idx, 1);
  }

  chrome.runtime.sendMessage(
    { type: 'UPDATE_SETTINGS', data: { disabledSites } },
    (res) => {
      if (res && res.success) {
        currentSettings = res.settings;
        updatePowerUI();
      }
    }
  );
});

openSettingsBtn.addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});

openChatBtn.addEventListener('click', () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs[0]) return;
    chrome.tabs.sendMessage(tabs[0].id, { type: 'TOGGLE_CHAT' }, (res) => {
      if (chrome.runtime.lastError || !res?.success) {
        popupHintEl.textContent = res?.error || 'Refresh this http/https page or enable Manu first.';
        return;
      }
      window.close();
    });
  });
});
