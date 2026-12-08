'use strict';

/**
 * Manu Companion Content Script
 * Injects the Manu Nova avatar and Apple Liquid Glass coding chat panel
 * inside an isolated closed Shadow DOM.
 */

function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function isProtectedUrl(url) {
  return (
    url.includes('chrome://') ||
    url.includes('chrome-extension://') ||
    url.includes('moz-extension://') ||
    url.includes('safari-web-extension://') ||
    url.includes('edge://') ||
    url.includes('opera://') ||
    url.includes('brave://') ||
    url.includes('vivaldi://') ||
    url.includes('about:') ||
    url.includes('view-source:') ||
    url.includes('devtools:')
  );
}

function isManuAllowedOnPage(settings) {
  if (!settings || settings.enabled === false) {
    return false;
  }
  const disabledSites = Array.isArray(settings.disabledSites) ? settings.disabledSites : [];
  return !disabledSites.includes(window.location.hostname);
}

function unmountManu() {
  const existing = document.getElementById('manu-container');
  if (existing) {
    existing.remove();
  }
  if (window.Manu && typeof window.Manu.destroy === 'function') {
    window.Manu.destroy();
  }
  delete window.Manu;
}

function initManu() {
  if (!document.body) return;
  const pageUrl = `${window.location.protocol}//${window.location.host}`;
  if (isProtectedUrl(pageUrl)) {
    return;
  }

  chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (response) => {
    const settings = (!chrome.runtime.lastError && response && response.success) ? response.settings : {};
    if (isManuAllowedOnPage(settings) && !document.getElementById('manu-container')) {
      createManu(settings);
    }
  });
}

if (chrome.storage && chrome.storage.onChanged) {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local' || !changes.settings?.newValue) return;
    const nextSettings = changes.settings.newValue;
    const shouldShow = isManuAllowedOnPage(nextSettings);
    const exists = Boolean(document.getElementById('manu-container'));

    if (!shouldShow && exists) {
      unmountManu();
    } else if (shouldShow && !exists && !isProtectedUrl(`${window.location.protocol}//${window.location.host}`)) {
      createManu(nextSettings);
    }
  });
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === 'TOGGLE_CHAT') {
    if (window.Manu && typeof window.Manu.toggleChat === 'function') {
      const isOpen = window.Manu.toggleChat();
      sendResponse({ success: true, isOpen });
    } else {
      sendResponse({ success: false, error: 'Manu is disabled on this site.' });
    }
    return true;
  }
  return false;
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initManu);
} else {
  initManu();
}

function resolveThemeMode(themePref) {
  if (themePref === 'light' || themePref === 'dark') {
    return themePref;
  }
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
    return 'light';
  }
  return 'dark';
}

function createManu(settings = {}) {
  const mascot = globalThis.ManuMascot;
  const markdown = globalThis.ManuMarkdown;
  const styles = globalThis.ManuStyles;
  const voice = globalThis.ManuVoice || null;

  if (!mascot || !markdown || !styles) {
    console.error('[Manu] Required extension components failed to load');
    return;
  }

  let mergedSettings = {
    backendUrl: 'https://manu-companion-backend.vercel.app',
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
    theme: 'auto',
    ...settings,
  };

  // Host container
  const host = document.createElement('div');
  host.id = 'manu-container';
  host.style.display = 'block';
  host.style.position = 'fixed';
  host.style.zIndex = '2147483647';
  host.style.pointerEvents = 'auto';
  document.body.appendChild(host);

  const shadow = host.attachShadow({ mode: 'closed' });

  const styleEl = document.createElement('style');
  styleEl.textContent = styles.getManuGlassStyles();
  shadow.appendChild(styleEl);

  const rootWrap = document.createElement('div');
  rootWrap.className = 'manu-root';
  shadow.appendChild(rootWrap);

  // Avatar
  const avatar = document.createElement('div');
  avatar.id = 'manu-avatar';
  avatar.className = 'manu-avatar manu-idle';
  avatar.setAttribute('role', 'button');
  avatar.setAttribute('tabindex', '0');
  avatar.setAttribute('aria-label', 'Toggle Manu Nova AI Chat');
  avatar.innerHTML = mascot.getManuNovaSVG('float');

  // Welcome bubble
  const welcomeBubble = document.createElement('div');
  welcomeBubble.id = 'manu-welcome-bubble';
  welcomeBubble.className = 'manu-welcome-bubble manu-hidden';
  welcomeBubble.textContent = "Hi! I'm Manu Nova — ready to code!";

  // Chat panel
  const chatPanel = document.createElement('section');
  chatPanel.id = 'manu-chat-panel';
  chatPanel.className = 'manu-chat-panel manu-hidden';
  chatPanel.setAttribute('aria-label', 'Manu Nova Chat');
  chatPanel.innerHTML = `
    <div class="manu-chat-header">
      <div class="manu-header-brand">
        <div class="manu-header-mascot" id="manu-header-mascot" aria-hidden="true">${mascot.getManuNovaSVG('header')}</div>
        <div class="manu-header-titles">
          <h2>Manu Nova</h2>
          <span class="manu-emotion-pill" id="manu-emotion-label">idle</span>
        </div>
      </div>
      <div class="manu-header-actions">
        <button type="button" class="manu-off-btn" id="manu-hide-site" title="Turn off Manu on this website" aria-label="Turn off Manu on this website">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>
          <span>Off</span>
        </button>
        <button type="button" class="manu-icon-btn" id="manu-voice-toggle" title="Toggle Manu Voice" aria-label="Toggle Manu Voice">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
        </button>
        <button type="button" class="manu-icon-btn" id="manu-clear-history" title="Clear conversation" aria-label="Clear conversation">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
        </button>
        <button type="button" class="manu-icon-btn" id="manu-settings-btn" title="Settings" aria-label="Open Settings">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        </button>
        <button type="button" class="manu-icon-btn" id="manu-chat-close" title="Close chat" aria-label="Close chat">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>
      </div>
    </div>
    <div id="manu-messages" class="manu-messages" role="log" aria-live="polite"></div>
    <div class="manu-quick-chips" aria-label="Quick coding prompts">
      <button type="button" class="manu-chip" data-prompt="Explain how this works step by step: ">Explain</button>
      <button type="button" class="manu-chip" data-prompt="Find bugs and edge cases in this code: ">Find Bugs</button>
      <button type="button" class="manu-chip" data-prompt="Refactor this cleanly with best practices: ">Refactor</button>
      <button type="button" class="manu-chip" data-prompt="Write unit tests for: ">Write Tests</button>
    </div>
    <div class="manu-chat-input-area">
      <textarea id="manu-message-input" rows="1" placeholder="Ask Manu Nova... (Shift+Enter for newline)" maxlength="2000" aria-label="Message Manu"></textarea>
      <button type="button" class="manu-mic-btn" id="manu-mic-btn" title="Voice input (Mic)" aria-label="Voice input">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
      </button>
      <button type="button" id="manu-send-btn">Send</button>
    </div>
  `;

  rootWrap.appendChild(avatar);
  rootWrap.appendChild(welcomeBubble);
  rootWrap.appendChild(chatPanel);

  // State
  let currentEmotion = 'idle';
  let isDragging = false;
  let wasDragged = false;
  let isChatOpen = false;
  let isSending = false;
  let conversationHistory = [];
  let blinkTimer = null;
  let eyeTrackRaf = null;

  const headerMascot = shadow.getElementById('manu-header-mascot');
  const emotionLabelEl = shadow.getElementById('manu-emotion-label');
  const messageInput = shadow.getElementById('manu-message-input');
  const sendBtn = shadow.getElementById('manu-send-btn');
  const micBtn = shadow.getElementById('manu-mic-btn');
  const voiceToggleBtn = shadow.getElementById('manu-voice-toggle');
  const closeBtn = shadow.getElementById('manu-chat-close');
  const hideSiteBtn = shadow.getElementById('manu-hide-site');
  const clearBtn = shadow.getElementById('manu-clear-history');
  const settingsBtn = shadow.getElementById('manu-settings-btn');
  const messagesContainer = shadow.getElementById('manu-messages');
  let activeRecognizer = null;
  let isListening = false;

  function setSpeakingAnim(active) {
    avatar.classList.toggle('manu-speaking', active);
    if (headerMascot) headerMascot.classList.toggle('manu-speaking', active);
  }

  function speakReply(text) {
    if (!voice || mergedSettings.voiceEnabled === false) return false;
    return voice.speakText(text, {
      volume: mergedSettings.volume,
      rate: mergedSettings.voiceRate,
      lang: mergedSettings.voiceLang,
      style: mergedSettings.voiceStyle,
      onStart: () => setSpeakingAnim(true),
      onEnd: () => setSpeakingAnim(false),
    });
  }

  function syncVoiceButtonUI() {
    if (!voiceToggleBtn) return;
    const on = mergedSettings.voiceEnabled !== false;
    voiceToggleBtn.classList.toggle('manu-voice-on', on);
    voiceToggleBtn.title = on ? 'Voice replies ON (click to mute)' : 'Voice replies Muted (click to enable)';
    voiceToggleBtn.setAttribute('aria-pressed', String(on));
  }

  function applySettingsToUI() {
    const size = Math.min(160, Math.max(40, Number(mergedSettings.avatarSize) || 80));
    avatar.style.width = `${size}px`;
    avatar.style.height = `${size}px`;
    host.setAttribute('data-theme', resolveThemeMode(mergedSettings.theme));
    host.setAttribute('data-reduced-motion', String(Boolean(mergedSettings.reducedMotion)));
    syncVoiceButtonUI();
  }

  function applyAvatarPosition() {
    const size = Math.min(160, Math.max(40, Number(mergedSettings.avatarSize) || 80));
    const { x, y } = mergedSettings.avatarPosition || {};
    if (typeof x === 'number' && typeof y === 'number') {
      const clampedX = Math.max(8, Math.min(window.innerWidth - size - 8, x));
      const clampedY = Math.max(8, Math.min(window.innerHeight - size - 8, y));
      host.style.left = `${clampedX}px`;
      host.style.top = `${clampedY}px`;
      host.style.right = 'auto';
      host.style.bottom = 'auto';
    } else {
      host.style.left = 'auto';
      host.style.top = 'auto';
      host.style.right = '20px';
      host.style.bottom = '20px';
    }
    if (isChatOpen) {
      positionChatPanel();
    }
  }

  function positionChatPanel() {
    const avatarRect = avatar.getBoundingClientRect();
    const panelWidth = Math.min(392, window.innerWidth - 24);
    const panelHeight = Math.min(560, window.innerHeight - 32);
    const gap = 14;

    // Prefer opening above avatar if space allows, otherwise below
    let top = avatarRect.top - panelHeight - gap;
    if (top < 12) {
      top = Math.min(window.innerHeight - panelHeight - 12, avatarRect.bottom + gap);
    }
    top = Math.max(12, top);

    // Align right edge with avatar, clamped inside viewport
    let left = avatarRect.right - panelWidth;
    if (left < 12) {
      left = avatarRect.left;
    }
    left = Math.max(12, Math.min(window.innerWidth - panelWidth - 12, left));

    chatPanel.style.left = `${Math.round(left)}px`;
    chatPanel.style.top = `${Math.round(top)}px`;
  }

  function setEmotion(emotion) {
    if (!mascot.EMOTIONS[emotion]) return;
    currentEmotion = emotion;
    const stateClass = mascot.ANIMATION_STATES[emotion] || 'manu-idle';
    avatar.className = `manu-avatar ${stateClass}${isDragging ? ' manu-dragging' : ''}`;
    mascot.applyMascotEmotion(shadow, emotion);
    if (emotionLabelEl) {
      emotionLabelEl.textContent = emotion;
    }
  }

  function stopBlinkCycle() {
    if (blinkTimer) {
      clearTimeout(blinkTimer);
      blinkTimer = null;
    }
  }

  function startBlinkCycle() {
    stopBlinkCycle();
    if (mergedSettings.reducedMotion) return;

    blinkTimer = setTimeout(() => {
      if (!isDragging && currentEmotion !== 'sleepy') {
        avatar.classList.add('manu-is-blinking');
        if (headerMascot) headerMascot.classList.add('manu-is-blinking');
        setTimeout(() => {
          avatar.classList.remove('manu-is-blinking');
          if (headerMascot) headerMascot.classList.remove('manu-is-blinking');
          startBlinkCycle();
        }, 140);
      } else {
        startBlinkCycle();
      }
    }, getRandomInt(3000, 6500));
  }

  // Cursor eye-tracking (rAF-throttled)
  function onDocMouseMove(e) {
    if (mergedSettings.reducedMotion || isDragging || currentEmotion === 'sleepy') return;
    if (eyeTrackRaf) return;

    const clientX = e.clientX;
    const clientY = e.clientY;
    eyeTrackRaf = requestAnimationFrame(() => {
      eyeTrackRaf = null;
      const rect = avatar.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const angle = Math.atan2(clientY - centerY, clientX - centerX);
      const maxMove = 3.5;
      const x = (Math.cos(angle) * maxMove).toFixed(2);
      const y = (Math.sin(angle) * maxMove).toFixed(2);

      shadow.querySelectorAll('.manu-pupil').forEach((pupil) => {
        pupil.style.transform = `translate(${x}px, ${y}px)`;
      });
    });
  }
  document.addEventListener('mousemove', onDocMouseMove);

  // Cross-browser mouse + touch dragging with 5px threshold
  let startX = 0;
  let startY = 0;
  let initialLeft = 0;
  let initialTop = 0;

  const debouncedSavePosition = debounce((x, y) => {
    mergedSettings.avatarPosition = { x, y };
    chrome.runtime.sendMessage({
      type: 'SAVE_AVATAR_POSITION',
      data: { x, y },
    });
  }, 350);

  function onPointerMove(e) {
    if (!isDragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (!wasDragged && Math.hypot(dx, dy) > 5) {
      wasDragged = true;
      avatar.classList.add('manu-dragging');
    }
    if (!wasDragged) return;

    const size = avatar.offsetWidth || 80;
    const newX = Math.max(8, Math.min(window.innerWidth - size - 8, initialLeft + dx));
    const newY = Math.max(8, Math.min(window.innerHeight - size - 8, initialTop + dy));

    host.style.left = `${newX}px`;
    host.style.top = `${newY}px`;
    host.style.right = 'auto';
    host.style.bottom = 'auto';

    if (isChatOpen) {
      positionChatPanel();
    }
    debouncedSavePosition(newX, newY);
  }

  function onPointerUp() {
    if (!isDragging) return;
    isDragging = false;
    avatar.classList.remove('manu-dragging');
    document.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('pointerup', onPointerUp);
    document.removeEventListener('pointercancel', onPointerUp);

    if (wasDragged) {
      const rect = host.getBoundingClientRect();
      mergedSettings.avatarPosition = { x: rect.left, y: rect.top };
      chrome.runtime.sendMessage({
        type: 'SAVE_AVATAR_POSITION',
        data: { x: rect.left, y: rect.top },
      });
    }
  }

  avatar.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    isDragging = true;
    wasDragged = false;
    startX = e.clientX;
    startY = e.clientY;
    const hostRect = host.getBoundingClientRect();
    initialLeft = hostRect.left;
    initialTop = hostRect.top;

    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerup', onPointerUp);
    document.addEventListener('pointercancel', onPointerUp);
  });

  // Single click listener (ignored if user dragged)
  avatar.addEventListener('click', () => {
    if (wasDragged) {
      wasDragged = false;
      return;
    }
    avatar.classList.add('manu-clicked');
    setTimeout(() => avatar.classList.remove('manu-clicked'), 160);
    toggleChat();
  });

  avatar.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleChat();
    }
  });

  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (isChatOpen) toggleChat();
  });

  function toggleChat(forceState) {
    isChatOpen = typeof forceState === 'boolean' ? forceState : !isChatOpen;

    if (isChatOpen) {
      positionChatPanel();
      chatPanel.classList.remove('manu-hidden');
      welcomeBubble.classList.add('manu-hidden');
      setEmotion('curious');
      loadConversationHistory();
      setTimeout(() => messageInput.focus(), 60);
    } else {
      chatPanel.classList.add('manu-hidden');
      if (voice) voice.stopSpeaking();
      if (activeRecognizer && isListening) {
        try { activeRecognizer.stop(); } catch (_err) { /* ignore */ }
      }
      setSpeakingAnim(false);
      setEmotion('idle');
    }
  }

  function loadConversationHistory() {
    chrome.runtime.sendMessage({ type: 'GET_CONVERSATION_HISTORY' }, (response) => {
      if (chrome.runtime.lastError) return;
      if (response && response.success) {
        conversationHistory = response.history || [];
        renderConversationHistory();
      }
    });
  }

  function renderConversationHistory() {
    messagesContainer.textContent = '';
    if (conversationHistory.length === 0 && mergedSettings.showWelcomeMessage) {
      addMessage('assistant', "Hi! I'm **Manu Nova**. Paste code or ask anything to get started.", false);
    }
    conversationHistory.forEach((msg) => {
      addMessage(msg.role, msg.content, false);
    });
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  function addMessage(role, content, save = true, isError = false) {
    const messageEl = document.createElement('div');
    messageEl.className = `manu-message manu-${role}${isError ? ' manu-error' : ''}`;

    const bubble = document.createElement('div');
    bubble.className = 'manu-message-bubble';
    if (role === 'assistant') {
      markdown.renderMessageContent(bubble, content, document);
    } else {
      bubble.textContent = content;
    }

    const metaRow = document.createElement('div');
    metaRow.className = 'manu-msg-meta';

    const timeEl = document.createElement('div');
    timeEl.className = 'manu-message-time';
    timeEl.style.marginTop = '0';
    timeEl.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    metaRow.appendChild(timeEl);

    if (role === 'assistant' && voice && voice.isSpeechSynthesisSupported() && !isError) {
      const speakBtn = document.createElement('button');
      speakBtn.type = 'button';
      speakBtn.className = 'manu-msg-speak';
      speakBtn.title = 'Listen to reply';
      speakBtn.setAttribute('aria-label', 'Listen to reply');
      speakBtn.textContent = '🔊';
      speakBtn.addEventListener('click', () => {
        voice.speakText(content, {
          volume: mergedSettings.volume,
          rate: mergedSettings.voiceRate,
          lang: mergedSettings.voiceLang,
          style: mergedSettings.voiceStyle,
          onStart: () => setSpeakingAnim(true),
          onEnd: () => setSpeakingAnim(false),
        });
      });
      metaRow.appendChild(speakBtn);
    }

    messageEl.appendChild(bubble);
    messageEl.appendChild(metaRow);
    messagesContainer.appendChild(messageEl);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    if (save) {
      conversationHistory.push({ role, content, timestamp: new Date().toISOString() });
      if (conversationHistory.length > 40) {
        conversationHistory = conversationHistory.slice(-40);
      }
      chrome.runtime.sendMessage({
        type: 'SAVE_CONVERSATION_HISTORY',
        data: conversationHistory,
      });
    }
  }

  function autoResizeInput() {
    messageInput.style.height = 'auto';
    messageInput.style.height = `${Math.min(messageInput.scrollHeight, 110)}px`;
  }

  async function sendMessage() {
    if (isSending) return;
    const content = messageInput.value.trim();
    if (!content) return;

    isSending = true;
    sendBtn.disabled = true;
    addMessage('user', content);
    messageInput.value = '';
    autoResizeInput();

    setEmotion('thinking');

    const loadingEl = document.createElement('div');
    loadingEl.className = 'manu-message manu-assistant';
    const loadingBubble = document.createElement('div');
    loadingBubble.className = 'manu-message-bubble';
    loadingBubble.innerHTML = '<div class="manu-typing-dots" aria-label="Manu is thinking"><span></span><span></span><span></span></div>';
    loadingEl.appendChild(loadingBubble);
    messagesContainer.appendChild(loadingEl);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    const payloadMessages = conversationHistory
      .slice(-20)
      .map((m) => ({ role: m.role, content: m.content }));

    let settled = false;
    const safetyTimer = setTimeout(() => {
      if (settled) return;
      settled = true;
      loadingEl.remove();
      isSending = false;
      sendBtn.disabled = false;
      setEmotion('sad');
      addMessage('assistant', 'Response timed out — please check your connection or reload the extension.', false, true);
    }, 35000);

    try {
      chrome.runtime.sendMessage(
        {
          type: 'CHAT_REQUEST',
          data: {
            messages: payloadMessages,
            temperature: 0.7,
            model: mergedSettings.xaiModel,
          },
        },
        (response) => {
          if (settled) return;
          settled = true;
          clearTimeout(safetyTimer);
          loadingEl.remove();
          isSending = false;
          sendBtn.disabled = false;

          if (chrome.runtime.lastError || !response || !response.success) {
            setEmotion('sad');
            const errMsg = chrome.runtime.lastError?.message || response?.error || 'Could not reach backend server.';
            addMessage('assistant', errMsg, false, true);
            return;
          }

          const rawReply = response.data?.message?.content || "I'm having trouble responding right now.";
          const parsed = mascot.parseEmotionFromReply(rawReply);

          setEmotion(parsed.emotion);
          if (voice && mergedSettings.voiceEnabled !== false) {
            voice.playChime('receive', mergedSettings.volume);
            const spoke = speakReply(parsed.text);
            if (!spoke) {
              setSpeakingAnim(true);
              setTimeout(() => setSpeakingAnim(false), 1100);
            }
          } else {
            setSpeakingAnim(true);
            setTimeout(() => setSpeakingAnim(false), 1100);
          }
          addMessage('assistant', parsed.text);
        }
      );
    } catch (_err) {
      if (settled) return;
      settled = true;
      clearTimeout(safetyTimer);
      loadingEl.remove();
      isSending = false;
      sendBtn.disabled = false;
      setEmotion('sad');
      addMessage('assistant', 'Extension was reloaded — please refresh this page (F5) to reconnect.', false, true);
    }
  }

  // Prevent host webpages from hijacking typing or Send clicks
  ['keydown', 'keyup', 'keypress'].forEach((evtName) => {
    chatPanel.addEventListener(evtName, (e) => e.stopPropagation());
  });

  sendBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (voice && mergedSettings.voiceEnabled !== false) {
      voice.playChime('send', mergedSettings.volume);
    }
    sendMessage();
  });

  if (voiceToggleBtn) {
    voiceToggleBtn.addEventListener('click', () => {
      const nextVoice = mergedSettings.voiceEnabled === false;
      mergedSettings.voiceEnabled = nextVoice;
      if (!nextVoice && voice) {
        voice.stopSpeaking();
        setSpeakingAnim(false);
      }
      syncVoiceButtonUI();
      chrome.runtime.sendMessage({
        type: 'UPDATE_SETTINGS',
        data: { voiceEnabled: nextVoice },
      });
    });
  }

  if (micBtn) {
    micBtn.addEventListener('click', () => {
      if (!voice) return;
      if (isListening && activeRecognizer) {
        try { activeRecognizer.stop(); } catch (_err) { /* ignore */ }
        return;
      }

      const recognizer = voice.createRecognizer({
        lang: mergedSettings.voiceLang || 'en-US',
        onStart: () => {
          isListening = true;
          micBtn.classList.add('manu-listening');
          setEmotion('curious');
          if (mergedSettings.voiceEnabled !== false) {
            voice.playChime('listen', mergedSettings.volume);
          }
        },
        onResult: ({ finalText, interimText }) => {
          const combined = [finalText, interimText].filter(Boolean).join(' ').trim();
          if (combined) {
            messageInput.value = combined;
            autoResizeInput();
          }
        },
        onError: (errCode) => {
          isListening = false;
          micBtn.classList.remove('manu-listening');
          setEmotion('sad');
          const msg = errCode === 'not-allowed'
            ? 'Microphone permission denied for this site.'
            : (errCode === 'network'
              ? 'Browser speech recognition service is unavailable (typing & TTS replies still work).'
              : `Voice input stopped (${errCode}).`);
          addMessage('assistant', msg, false, true);
        },
        onEnd: (finalText) => {
          isListening = false;
          micBtn.classList.remove('manu-listening');
          if (finalText) {
            messageInput.value = finalText;
            autoResizeInput();
            if (mergedSettings.voiceAutoSend !== false) {
              sendMessage();
            } else {
              messageInput.focus();
            }
          }
        },
      });

      if (!recognizer) {
        addMessage('assistant', 'Voice mic is not supported in this browser (TTS voice replies still work!).', false, true);
        return;
      }

      activeRecognizer = recognizer;
      try {
        recognizer.start();
      } catch (_err) {
        isListening = false;
        micBtn.classList.remove('manu-listening');
      }
    });
  }
  messageInput.addEventListener('input', autoResizeInput);
  messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    } else if (e.key === 'Escape' && isChatOpen) {
      toggleChat(false);
    }
  });

  shadow.querySelectorAll('.manu-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const prefix = chip.getAttribute('data-prompt') || '';
      messageInput.value = prefix + messageInput.value;
      autoResizeInput();
      messageInput.focus();
    });
  });

  clearBtn.addEventListener('click', () => {
    conversationHistory = [];
    chrome.runtime.sendMessage({ type: 'CLEAR_CONVERSATION_HISTORY' });
    renderConversationHistory();
    setEmotion('shy');
  });

  hideSiteBtn.addEventListener('click', () => {
    const disabled = Array.isArray(mergedSettings.disabledSites) ? [...mergedSettings.disabledSites] : [];
    if (!disabled.includes(window.location.hostname)) {
      disabled.push(window.location.hostname);
    }
    chrome.runtime.sendMessage({
      type: 'UPDATE_SETTINGS',
      data: { disabledSites: disabled },
    });
  });

  settingsBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'OPEN_SETTINGS' });
  });

  // Sync live settings changes (theme, reducedMotion, avatarSize)
  function onStorageChanged(changes, areaName) {
    if (areaName === 'local' && changes.settings?.newValue) {
      mergedSettings = { ...mergedSettings, ...changes.settings.newValue };
      applySettingsToUI();
      applyAvatarPosition();
      if (mergedSettings.reducedMotion) {
        stopBlinkCycle();
      } else {
        startBlinkCycle();
      }
    }
  }
  if (chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener(onStorageChanged);
  }

  window.addEventListener('resize', applyAvatarPosition);
  const mediaQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  function onThemeMediaChange() {
    if (mergedSettings.theme === 'auto') {
      applySettingsToUI();
    }
  }
  if (mediaQuery) {
    mediaQuery.addEventListener('change', onThemeMediaChange);
  }

  // Initialize UI & animations
  applySettingsToUI();
  applyAvatarPosition();
  setEmotion('idle');
  startBlinkCycle();

  if (mergedSettings.showWelcomeMessage) {
    welcomeBubble.classList.remove('manu-hidden');
    setTimeout(() => welcomeBubble.classList.add('manu-hidden'), 3200);
  }

  window.Manu = {
    setEmotion,
    toggleChat: (force) => {
      toggleChat(force);
      return isChatOpen;
    },
    destroy: () => {
      stopBlinkCycle();
      if (voice) voice.stopSpeaking();
      if (activeRecognizer && isListening) {
        try { activeRecognizer.stop(); } catch (_err) { /* ignore */ }
      }
      document.removeEventListener('mousemove', onDocMouseMove);
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('resize', applyAvatarPosition);
      if (mediaQuery) mediaQuery.removeEventListener('change', onThemeMediaChange);
      if (chrome.storage && chrome.storage.onChanged) {
        chrome.storage.onChanged.removeListener(onStorageChanged);
      }
    },
    getVersion: () => '1.3.2',
  };
}
