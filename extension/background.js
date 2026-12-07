'use strict';

/**
 * Manu Companion Background Service Worker
 * Manages extension lifecycle, settings, and message routing.
 */

const EXTENSION_ID = chrome.runtime.id;
const DEFAULT_SETTINGS = {
  backendUrl: 'http://127.0.0.1:8787',
  xaiModel: 'grok-beta',
  avatarPosition: { x: window.innerWidth - 120, y: window.innerHeight - 120 },
  avatarSize: 80,
  volume: 0.7,
  reducedMotion: false,
  showWelcomeMessage: true,
  language: 'en',
  theme: 'auto', // auto, light, dark
};

/**
 * Initialize default settings on install.
 */
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log(`[Manu] Extension installed: ${details.reason}`);

  if (details.reason === 'install') {
    await chrome.storage.local.set({ settings: DEFAULT_SETTINGS });
    await chrome.storage.local.set({ conversationHistory: [] });
    await chrome.storage.local.set({ isFirstVisit: true });
    console.log('[Manu] Default settings initialized');
  }

  if (details.reason === 'update') {
    console.log('[Manu] Extension updated');
  }
});

/**
 * Handle messages from content scripts and popup.
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const { type, data } = message;

  switch (type) {
    case 'GET_SETTINGS':
      chrome.storage.local.get(['settings'], (result) => {
        sendResponse({ success: true, settings: result.settings || DEFAULT_SETTINGS });
      });
      return true; // Keep channel open for async response

    case 'UPDATE_SETTINGS':
      chrome.storage.local.get(['settings'], (result) => {
        const current = result.settings || DEFAULT_SETTINGS;
        const updated = { ...current, ...data };
        chrome.storage.local.set({ settings: updated }, () => {
          sendResponse({ success: true, settings: updated });
        });
      });
      return true;

    case 'GET_CONVERSATION_HISTORY':
      chrome.storage.local.get(['conversationHistory'], (result) => {
        sendResponse({ success: true, history: result.conversationHistory || [] });
      });
      return true;

    case 'SAVE_CONVERSATION_HISTORY':
      chrome.storage.local.set({ conversationHistory: data }, () => {
        sendResponse({ success: true });
      });
      return true;

    case 'CLEAR_CONVERSATION_HISTORY':
      chrome.storage.local.set({ conversationHistory: [] }, () => {
        sendResponse({ success: true });
      });
      return true;

    case 'GET_EXTENSION_ID':
      sendResponse({ success: true, extensionId: EXTENSION_ID });
      return true;

    case 'SAVE_AVATAR_POSITION':
      chrome.storage.local.get(['settings'], (result) => {
        const current = result.settings || DEFAULT_SETTING;
        current.avatarPosition = data;
        chrome.storage.local.set({ settings: current }, () => {
          sendResponse({ success: true });
        });
      });
      return true;

    default:
      sendResponse({ success: false, error: 'Unknown message type' });
      return false;
  }
});

/**
 * Handle extension icon click - open popup or toggle chat.
 */
chrome.action.onClicked.addListener((tab) => {
  // Open popup (handled by default_popup in manifest)
  console.log('[Manu] Extension icon clicked');
});

/**
 * Log errors from content scripts.
 */
chrome.runtime.onMessageExternal.addListener((message, sender, sendResponse) => {
  sendResponse({ success: false, error: 'External messages not supported' });
});