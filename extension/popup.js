'use strict';

/**
 * Manu Companion Popup Script
 */

const backendStatusEl = document.getElementById('backend-status');
const extensionIdEl = document.getElementById('extension-id');
const openSettingsBtn = document.getElementById('open-settings');
const openChatBtn = document.getElementById('open-chat');

// Get extension ID
chrome.runtime.sendMessage(
  { type: 'GET_EXTENSION_ID' },
  (response) => {
    if (response && response.success) {
      extensionIdEl.textContent = response.extensionId;
    }
  }
);

// Check backend health
async function checkBackend() {
  try {
    const response = await fetch('http://127.0.0.1:8787/health', {
      method: 'GET',
      timeout: 3000,
    });
    if (response.ok) {
      const data = await response.json();
      backendStatusEl.textContent = data.xai.configured ? 'Online (AI Configured)' : 'Online (AI Not Configured)';
      backendStatusEl.className = 'status-value ' + (data.xai.configured ? 'ok' : 'warn');
    } else {
      backendStatusEl.textContent = 'Online (Error)';
      backendStatusEl.className = 'status-value warn';
    }
  } catch (err) {
    backendStatusEl.textContent = 'Offline';
    backendStatusEl.className = 'status-value error';
    console.error('[Manu Popup] Backend check failed:', err);
  }
}

checkBackend();

// Open settings page
openSettingsBtn.addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});

// Open chat - send message to content script
openChatBtn.addEventListener('click', () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]) {
      chrome.tabs.sendMessage(tabs[0].id, { type: 'TOGGLE_CHAT' }, (response) => {
        if (chrome.runtime.lastError) {
          console.error('[Manu Popup] Could not toggle chat:', chrome.runtime.lastError);
        }
      });
    }
  });
  window.close();
});