'use strict';

/**
 * Manu Companion Background Service Worker
 * Manages extension lifecycle, settings, and secure backend API proxying.
 */

const PRODUCTION_BACKEND_URL = 'https://manu-companion-backend.vercel.app';
const LEGACY_LOCAL_URL = 'http://127.0.0.1:8787';

const EXTENSION_ID = chrome.runtime.id;
const DEFAULT_SETTINGS = {
  enabled: true,
  disabledSites: [],
  backendUrl: PRODUCTION_BACKEND_URL,
  xaiModel: '',
  avatarPosition: { x: null, y: null },
  avatarSize: 80,
  volume: 0.7,
  voiceEnabled: true,
  voiceAutoSend: true,
  voiceStyle: 'desi-uncle',
  voiceRate: 1.08,
  voiceLang: 'en-IN',
  reducedMotion: false,
  showWelcomeMessage: true,
  language: 'en',
  theme: 'auto', // auto, light, dark
};

function normalizeBackendUrl(rawUrl) {
  const value = String(rawUrl || DEFAULT_SETTINGS.backendUrl).trim().replace(/\/+$/, '');
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.origin;
    }
  } catch (_err) {
    // Fallback below
  }
  return DEFAULT_SETTINGS.backendUrl;
}

async function getMergedSettings() {
  const result = await chrome.storage.local.get(['settings', 'migratedVercelV1']);
  const merged = { ...DEFAULT_SETTINGS, ...(result.settings || {}) };
  if (!Array.isArray(merged.disabledSites)) {
    merged.disabledSites = [];
  }

  // Ensure existing installations migrate once from old local default to Vercel
  if (!result.migratedVercelV1) {
    if (!merged.backendUrl || merged.backendUrl === LEGACY_LOCAL_URL) {
      merged.backendUrl = PRODUCTION_BACKEND_URL;
    }
    if (merged.xaiModel === 'grok-beta') {
      merged.xaiModel = '';
    }
    await chrome.storage.local.set({ settings: merged, migratedVercelV1: true });
  }

  return merged;
}

async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Initialize default settings on install.
 */
chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    await chrome.storage.local.set({
      settings: DEFAULT_SETTINGS,
      conversationHistory: [],
      isFirstVisit: true,
      migratedVercelV1: true,
    });
  } else if (details.reason === 'update') {
    await getMergedSettings();
  }
});

/**
 * Handle messages from content scripts and popup.
 */
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  const { type, data } = message || {};

  (async () => {
    switch (type) {
      case 'GET_SETTINGS': {
        const settings = await getMergedSettings();
        sendResponse({ success: true, settings });
        break;
      }

      case 'UPDATE_SETTINGS': {
        const current = await getMergedSettings();
        const updated = { ...current, ...(data || {}) };
        await chrome.storage.local.set({ settings: updated });
        sendResponse({ success: true, settings: updated });
        break;
      }

      case 'GET_CONVERSATION_HISTORY': {
        const result = await chrome.storage.local.get(['conversationHistory']);
        sendResponse({
          success: true,
          history: Array.isArray(result.conversationHistory) ? result.conversationHistory : [],
        });
        break;
      }

      case 'SAVE_CONVERSATION_HISTORY': {
        const safeHistory = Array.isArray(data) ? data.slice(-40) : [];
        await chrome.storage.local.set({ conversationHistory: safeHistory });
        sendResponse({ success: true });
        break;
      }

      case 'CLEAR_CONVERSATION_HISTORY': {
        await chrome.storage.local.set({ conversationHistory: [] });
        sendResponse({ success: true });
        break;
      }

      case 'GET_EXTENSION_ID': {
        sendResponse({ success: true, extensionId: EXTENSION_ID });
        break;
      }

      case 'OPEN_SETTINGS': {
        try {
          if (chrome.runtime.openOptionsPage) {
            await chrome.runtime.openOptionsPage();
          } else {
            await chrome.tabs.create({ url: chrome.runtime.getURL('settings.html') });
          }
        } catch (_err) {
          await chrome.tabs.create({ url: chrome.runtime.getURL('settings.html') });
        }
        sendResponse({ success: true });
        break;
      }

      case 'SAVE_AVATAR_POSITION': {
        const current = await getMergedSettings();
        current.avatarPosition = data;
        await chrome.storage.local.set({ settings: current });
        sendResponse({ success: true });
        break;
      }

      case 'CHECK_HEALTH': {
        const settings = await getMergedSettings();
        const backendUrl = normalizeBackendUrl(settings.backendUrl);
        try {
          const res = await fetchWithTimeout(`${backendUrl}/health`, { method: 'GET' }, 3500);
          if (!res.ok) {
            sendResponse({ success: false, status: res.status, backendUrl, error: `HTTP ${res.status}` });
            return;
          }
          const payload = await res.json();
          sendResponse({ success: true, data: payload, backendUrl });
        } catch (err) {
          sendResponse({
            success: false,
            backendUrl,
            error: err.name === 'AbortError' ? 'Health check timed out' : err.message,
          });
        }
        break;
      }

      case 'CHAT_REQUEST': {
        const settings = await getMergedSettings();
        const backendUrl = normalizeBackendUrl(settings.backendUrl);
        const payload = {
          messages: Array.isArray(data?.messages) ? data.messages : [],
          temperature: typeof data?.temperature === 'number' ? data.temperature : 0.7,
        };
        const chosenModel = (data?.model || settings.xaiModel || '').trim();
        if (chosenModel) {
          payload.model = chosenModel;
        }

        try {
          const res = await fetchWithTimeout(
            `${backendUrl}/chat`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
            },
            32000
          );

          let json = null;
          try {
            json = await res.json();
          } catch (_e) {
            json = null;
          }

          if (!res.ok) {
            sendResponse({
              success: false,
              status: res.status,
              error: json?.message || `Server responded with ${res.status}`,
            });
            return;
          }

          sendResponse({ success: true, data: json });
        } catch (err) {
          sendResponse({
            success: false,
            error: err.name === 'AbortError'
              ? 'Request timed out. Please try again.'
              : 'Could not reach backend. Make sure the backend server is running.',
          });
        }
        break;
      }

      default:
        sendResponse({ success: false, error: 'Unknown message type' });
    }
  })().catch((err) => {
    sendResponse({ success: false, error: err?.message || 'Internal extension error' });
  });

  return true;
});

chrome.runtime.onMessageExternal.addListener((_message, _sender, sendResponse) => {
  sendResponse({ success: false, error: 'External messages not supported' });
});
