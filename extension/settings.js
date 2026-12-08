'use strict';

/**
 * Manu Companion Settings Page Script
 */

const backendUrlInput = document.getElementById('backend-url');
const xaiModelInput = document.getElementById('xai-model');
const enabledGlobalInput = document.getElementById('enabled-global');
const reducedMotionInput = document.getElementById('reduced-motion');
const showWelcomeInput = document.getElementById('show-welcome');
const avatarSizeInput = document.getElementById('avatar-size');
const themeSelect = document.getElementById('theme');
const disabledSitesList = document.getElementById('disabled-sites-list');
const saveBtn = document.getElementById('save-settings');
const clearHistoryBtn = document.getElementById('clear-history');
const alertSuccess = document.getElementById('alert-success');
const alertError = document.getElementById('alert-error');

let currentSettings = {};

function renderDisabledSites() {
  disabledSitesList.textContent = '';
  const sites = Array.isArray(currentSettings.disabledSites) ? currentSettings.disabledSites : [];
  if (sites.length === 0) {
    const empty = document.createElement('span');
    empty.style.cssText = 'font-size:12px;color:#94a3b8;';
    empty.textContent = 'None';
    disabledSitesList.appendChild(empty);
    return;
  }

  sites.forEach((host) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'secondary';
    btn.style.cssText = 'padding:4px 10px;font-size:12px;';
    btn.textContent = `${host} ×`;
    btn.title = `Show Manu on ${host} again`;
    btn.addEventListener('click', () => {
      const next = (currentSettings.disabledSites || []).filter((s) => s !== host);
      chrome.runtime.sendMessage({ type: 'UPDATE_SETTINGS', data: { disabledSites: next } }, (res) => {
        if (res && res.success) {
          currentSettings = res.settings;
          renderDisabledSites();
        }
      });
    });
    disabledSitesList.appendChild(btn);
  });
}

function loadSettings() {
  chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (response) => {
    if (response && response.success) {
      currentSettings = response.settings || {};
    }
    backendUrlInput.value = currentSettings.backendUrl || 'https://manu-companion-backend.vercel.app';
    xaiModelInput.value = currentSettings.xaiModel || '';
    enabledGlobalInput.checked = currentSettings.enabled !== false;
    reducedMotionInput.checked = currentSettings.reducedMotion === true;
    showWelcomeInput.checked = currentSettings.showWelcomeMessage !== false;
    avatarSizeInput.value = currentSettings.avatarSize || 80;
    themeSelect.value = currentSettings.theme || 'auto';
    renderDisabledSites();
  });
}

function validateBackendUrl(raw) {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.origin;
    }
  } catch (_err) {
    return null;
  }
  return null;
}

function saveSettings() {
  const rawUrl = backendUrlInput.value.trim() || 'https://manu-companion-backend.vercel.app';
  const validUrl = validateBackendUrl(rawUrl);
  if (!validUrl) {
    showError('Backend URL must be a valid http:// or https:// URL.');
    return;
  }

  const parsedSize = parseInt(avatarSizeInput.value, 10);
  const avatarSize = Number.isFinite(parsedSize) ? Math.min(160, Math.max(40, parsedSize)) : 80;
  avatarSizeInput.value = String(avatarSize);

  // Merge onto currentSettings so avatarPosition, volume, language are preserved
  const updated = {
    ...currentSettings,
    backendUrl: validUrl,
    xaiModel: xaiModelInput.value.trim(),
    enabled: enabledGlobalInput.checked,
    reducedMotion: reducedMotionInput.checked,
    showWelcomeMessage: showWelcomeInput.checked,
    avatarSize,
    theme: themeSelect.value || 'auto',
  };

  chrome.runtime.sendMessage({ type: 'UPDATE_SETTINGS', data: updated }, (response) => {
    if (chrome.runtime.lastError || !response?.success) {
      showError('Failed to save settings: ' + (chrome.runtime.lastError?.message || response?.error || 'Unknown error'));
      return;
    }
    currentSettings = response.settings;
    showSuccess('Settings saved successfully!');
  });
}

function clearHistory() {
  if (!confirm('Are you sure you want to clear all conversation history? This cannot be undone.')) {
    return;
  }

  chrome.runtime.sendMessage({ type: 'CLEAR_CONVERSATION_HISTORY' }, (response) => {
    if (chrome.runtime.lastError || !response?.success) {
      showError('Failed to clear history.');
      return;
    }
    showSuccess('Conversation history cleared!');
  });
}

function showSuccess(message) {
  alertSuccess.textContent = message;
  alertSuccess.classList.remove('hidden');
  alertError.classList.add('hidden');
  setTimeout(() => alertSuccess.classList.add('hidden'), 3000);
}

function showError(message) {
  alertError.textContent = message;
  alertError.classList.remove('hidden');
  alertSuccess.classList.add('hidden');
  setTimeout(() => alertError.classList.add('hidden'), 5000);
}

saveBtn.addEventListener('click', saveSettings);
clearHistoryBtn.addEventListener('click', clearHistory);
document.addEventListener('DOMContentLoaded', loadSettings);
