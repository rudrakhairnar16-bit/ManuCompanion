'use strict';

/**
 * Manu Companion Settings Page Script
 */

const backendUrlInput = document.getElementById('backend-url');
const xaiModelInput = document.getElementById('xai-model');
const reducedMotionInput = document.getElementById('reduced-motion');
const showWelcomeInput = document.getElementById('show-welcome');
const avatarSizeInput = document.getElementById('avatar-size');
const themeSelect = document.getElementById('theme');
const saveBtn = document.getElementById('save-settings');
const clearHistoryBtn = document.getElementById('clear-history');
const alertSuccess = document.getElementById('alert-success');
const alertError = document.getElementById('alert-error');

let currentSettings = {};

// Load settings from storage
function loadSettings() {
  chrome.storage.local.get(['settings'], (result) => {
    currentSettings = result.settings || {};

    backendUrlInput.value = currentSettings.backendUrl || 'http://127.0.0.1:8787';
    xaiModelInput.value = currentSettings.xaiModel || 'grok-beta';
    reducedMotionInput.checked = currentSettings.reducedMotion === true;
    showWelcomeInput.checked = currentSettings.showWelcomeMessage !== false;
    avatarSizeInput.value = currentSettings.avatarSize || 80;
    themeSelect.value = currentSettings.theme || 'auto';
  });
}

// Save settings
function saveSettings() {
  const settings = {
    backendUrl: backendUrlInput.value.trim() || 'http://127.0.0.1:8787',
    xaiModel: xaiModelInput.value.trim() || 'grok-beta',
    reducedMotion: reducedMotionInput.checked,
    showWelcomeMessage: showWelcomeInput.checked,
    avatarSize: parseInt(avatarSizeInput.value) || 80,
    theme: themeSelect.value || 'auto',
  };

  chrome.storage.local.set({ settings }, () => {
    if (chrome.runtime.lastError) {
      showError('Failed to save settings: ' + chrome.runtime.lastError.message);
      return;
    }
    currentSettings = settings;
    showSuccess('Settings saved successfully!');
  });
}

// Clear conversation history
function clearHistory() {
  if (!confirm('Are you sure you want to clear all conversation history? This cannot be undone.')) {
    return;
  }

  chrome.storage.local.set({ conversationHistory: [] }, () => {
    if (chrome.runtime.lastError) {
      showError('Failed to clear history: ' + chrome.runtime.lastError.message);
      return;
    }
    showSuccess('Conversation history cleared!');
  });
}

// Show success alert
function showSuccess(message) {
  alertSuccess.textContent = message;
  alertSuccess.classList.remove('hidden');
  alertError.classList.add('hidden');
  setTimeout(() => {
    alertSuccess.classList.add('hidden');
  }, 3000);
}

// Show error alert
function showError(message) {
  alertError.textContent = message;
  alertError.classList.remove('hidden');
  alertSuccess.classList.add('hidden');
  setTimeout(() => {
    alertError.classList.add('hidden');
  }, 5000);
}

// Event listeners
saveBtn.addEventListener('click', saveSettings);
clearHistoryBtn.addEventListener('click', clearHistory);

// Load settings on page load
document.addEventListener('DOMContentLoaded', loadSettings);