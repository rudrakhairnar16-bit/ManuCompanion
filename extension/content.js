'use strict';

/**
 * Manu Companion Content Script
 * Injects Manu avatar and chat panel into webpages.
 * Communicates with background script and backend API.
 */

// Simple debounce utility
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Wait for DOM to be ready
function initManu() {
  // Check if already initialized
  if (document.getElementById('manu-container')) {
    return;
  }

  // Check if page is a protected/restricted page
  const url = window.location.protocol + '//' + window.location.host;
  const isProtected =
    url.includes('chrome://') ||
    url.includes('chrome-extension://') ||
    url.includes('moz-extension://') ||
    url.includes('edge://') ||
    url.includes('opera://') ||
    url.includes('brave://') ||
    url.includes('about:') ||
    url.includes('view-source:') ||
    url.includes('devtools:');

  if (isProtected) {
    console.log('[Manu] Skipped protected page:', url);
    return;
  }

  // Load settings first, then create Manu
  chrome.runtime.sendMessage(
    { type: 'GET_SETTINGS' },
    (response) => {
      if (response && response.success) {
        createManu(response.settings);
      } else {
        createManu({});
      }
    }
  );
}

// Wait for document ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initManu);
} else {
  initManu();
}

function createManu(settings = {}) {
  const mergedSettings = {
    backendUrl: settings.backendUrl || 'http://127.0.0.1:8787',
    avatarPosition: settings.avatarPosition || { x: null, y: null },
    avatarSize: settings.avatarSize || 80,
    reducedMotion: settings.reducedMotion || false,
    showWelcomeMessage: settings.showWelcomeMessage !== false,
    theme: settings.theme || 'auto',
    ...settings,
  };

  // Create shadow host
  const host = document.createElement('div');
  host.id = 'manu-container';
  host.style.position = 'fixed';
  host.style.zIndex = '2147483647';
  host.style.pointerEvents = 'auto';
  host.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  document.body.appendChild(host);

  // Create shadow root
  const shadow = host.attachShadow({ mode: 'closed' });

  // Inject styles
  const style = document.createElement('style');
  style.textContent = getManuStyles();
  shadow.appendChild(style);

  // Create Manu avatar
  const avatar = document.createElement('div');
  avatar.id = 'manu-avatar';
  avatar.className = 'manu-avatar manu-idle';
  avatar.style.width = `${mergedSettings.avatarSize}px`;
  avatar.style.height = `${mergedSettings.avatarSize}px`;
  avatar.style.cursor = 'pointer';
  avatar.style.touchAction = 'none';

  // Create SVG Manu character
  avatar.innerHTML = getManuSVG();

  // Create chat panel (hidden by default)
  const chatPanel = document.createElement('div');
  chatPanel.id = 'manu-chat-panel';
  chatPanel.className = 'manu-chat-panel manu-hidden';
  chatPanel.innerHTML = getChatPanelHTML();

  // Create welcome message bubble
  const welcomeBubble = document.createElement('div');
  welcomeBubble.id = 'manu-welcome-bubble';
  welcomeBubble.className = 'manu-welcome-bubble manu-hidden';
  welcomeBubble.textContent = "Hi! I'm Manu!";

  // Append all elements
  shadow.appendChild(avatar);
  shadow.appendChild(welcomeBubble);
  shadow.appendChild(chatPanel);

  // Close chat button
  const closeBtn = shadow.getElementById('manu-chat-close');
  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleChat();
  });

  // Avatar click toggles chat
  avatar.addEventListener('click', () => {
    if (!isChatOpen) toggleChat();
  });

  // Send message
  const sendBtn = shadow.getElementById('manu-send-btn');
  const messageInput = shadow.getElementById('manu-message-input');

  sendBtn.addEventListener('click', () => sendMessage());
  messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  // Position avatar
  const positionAvatar = () => {
    const { x, y } = mergedSettings.avatarPosition;
    if (x !== null && y !== null) {
      host.style.left = `${x}px`;
      host.style.top = `${y}px`;
    } else {
      host.style.right = '20px';
      host.style.bottom = '20px';
    }
  };
  positionAvatar();

  // State management
  let currentEmotion = 'idle';
  let isDragging = false;
  let isChatOpen = false;
  let conversationHistory = [];
  let animationFrame = null;
  let blinkTimer = null;
  let moveTimer = null;
  let isReducedMotion = mergedSettings.reducedMotion;

  // Emotion definitions - all 11 states
  const EMOTIONS = {
    idle: { eyeState: 'open', mouthState: 'smile', eyebrowState: 'neutral', bodyState: 'neutral' },
    happy: { eyeState: 'open', mouthState: 'big-smile', eyebrowState: 'raised', bodyState: 'happy' },
    excited: { eyeState: 'wide', mouthState: 'open-smile', eyebrowState: 'raised', bodyState: 'excited' },
    sad: { eyeState: 'sad', mouthState: 'frown', eyebrowState: 'worried', bodyState: 'sad' },
    angry: { eyeState: 'narrow', mouthState: 'straight', eyebrowState: 'angry', bodyState: 'angry' },
    surprised: { eyeState: 'wide', mouthState: 'o', eyebrowState: 'raised', bodyState: 'surprised' },
    curious: { eyeState: 'looking-side', mouthState: 'small-smile', eyebrowState: 'raised', bodyState: 'curious' },
    thinking: { eyeState: 'looking-up', mouthState: 'straight', eyebrowState: 'raised', bodyState: 'thinking' },
    sarcastic: { eyeState: 'half-closed', mouthState: 'smirk', eyebrowState: 'one-raised', bodyState: 'sarcastic' },
    sleepy: { eyeState: 'half-closed', mouthState: 'small-smile', eyebrowState: 'neutral', bodyState: 'sleepy' },
    shy: { eyeState: 'looking-down', mouthState: 'small-smile', eyebrowState: 'neutral', bodyState: 'shy' },
    confident: { eyeState: 'confident', mouthState: 'smile', eyebrowState: 'raised', bodyState: 'confident' },
  };

  // Animation state machine
  const ANIMATION_STATES = {
    idle: 'manu-idle',
    blink: 'manu-blink',
    eyeTracking: 'manu-eye-tracking',
    hello: 'manu-hello',
    thinking: 'manu-thinking',
    happy: 'manu-happy',
    excited: 'manu-excited',
    sad: 'manu-sad',
    angry: 'manu-angry',
    surprised: 'manu-surprised',
    curious: 'manu-curious',
    sarcastic: 'manu-sarcastic',
    sleepy: 'manu-sleepy',
    shy: 'manu-shy',
    confident: 'manu-confident',
    speaking: 'manu-speaking',
    dragging: 'manu-dragging',
    clicked: 'manu-clicked',
  };

  // Set emotion
  function setEmotion(emotion) {
    if (EMOTIONS[emotion]) {
      currentEmotion = emotion;
      avatar.className = `manu-avatar ${ANIMATION_STATES[emotion] || 'manu-idle'}`;
    }
  }

  // Blink animation
  function startBlinkCycle() {
    if (isReducedMotion) return;

    blinkTimer = setTimeout(() => {
      setEmotion('blink');
      setTimeout(() => {
        setEmotion(currentEmotion);
        startBlinkCycle();
      }, 150);
    }, getRandomInt(3000, 7000));
  }

  function stopBlinkCycle() {
    if (blinkTimer) {
      clearTimeout(blinkTimer);
      blinkTimer = null;
    }
  }

  // Eye tracking - follow mouse
  function startEyeTracking() {
    if (isReducedMotion) return;

    document.addEventListener('mousemove', (e) => {
      if (isDragging || isChatOpen) return;

      const rect = avatar.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const angle = Math.atan2(e.clientY - centerY, e.clientX - centerX);

      const eyes = shadow.querySelectorAll('.manu-eye');
      eyes.forEach((eye) => {
        const pupil = eye.querySelector('.manu-pupil');
        if (pupil) {
          const maxMove = 8;
          const x = Math.cos(angle) * maxMove;
          const y = Math.sin(angle) * maxMove;
          pupil.style.transform = `translate(${x}px, ${y}px)`;
        }
      });
    });
  }

  // Reset eye position
  function resetEyes() {
    const pupils = shadow.querySelectorAll('.manu-pupil');
    pupils.forEach((pupil) => {
      pupil.style.transform = 'translate(0, 0)';
    });
  }

  // Draggable functionality
  let startX, startY, initialLeft, initialTop;

  avatar.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    if (e.target.closest('.manu-chat-button, .manu-chat-panel *')) return;

    isDragging = true;
    setEmotion('dragging');
    stopBlinkCycle();

    startX = e.clientX;
    startY = e.clientY;

    const hostRect = host.getBoundingClientRect();
    initialLeft = hostRect.left;
    initialTop = hostRect.top;

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  });

  function onMouseMove(e) {
    if (!isDragging) return;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    host.style.left = `${initialLeft + dx}px`;
    host.style.top = `${initialTop + dy}px`;
    host.style.right = 'auto';
    host.style.bottom = 'auto';

    // Save position to storage (debounced)
    const savePosition = debounce(() => {
      const rect = host.getBoundingClientRect();
      chrome.runtime.sendMessage({
        type: 'SAVE_AVATAR_POSITION',
        data: { x: rect.left, y: rect.top },
      });
    }, 500);
    savePosition();
  }

  function onMouseUp(e) {
    if (!isDragging) return;
    isDragging = false;
    setEmotion(currentEmotion);
    startBlinkCycle();

    document.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('mouseup', onMouseUp);

    // Save final position
    const rect = host.getBoundingClientRect();
    chrome.runtime.sendMessage({
      type: 'SAVE_AVATAR_POSITION',
      data: { x: rect.left, y: rect.top },
    });
  }

  // Click to open chat
  avatar.addEventListener('click', (e) => {
    if (isDragging) return;
    isDragging = false;

    setEmotion('clicked');
    setTimeout(() => {
      toggleChat();
    }, 200);
  });

  // Toggle chat panel
  function toggleChat() {
    isChatOpen = !isChatOpen;

    if (isChatOpen) {
      chatPanel.classList.remove('manu-hidden');
      welcomeBubble.classList.add('manu-hidden');
      setEmotion('thinking');
      loadConversationHistory();
    } else {
      chatPanel.classList.add('manu-hidden');
      setEmotion('idle');
    }
  }

  // Load conversation history
  function loadConversationHistory() {
    chrome.runtime.sendMessage(
      { type: 'GET_CONVERSATION_HISTORY' },
      (response) => {
        if (response && response.success) {
          conversationHistory = response.history || [];
          renderConversationHistory();
        }
      }
    );
  }

  // Render conversation history in chat
  function renderConversationHistory() {
    const messagesContainer = shadow.getElementById('manu-messages');
    if (!messagesContainer) return;

    messagesContainer.innerHTML = '';

    if (conversationHistory.length === 0 && mergedSettings.showWelcomeMessage) {
      addMessage('assistant', "Hi! I'm Manu! How can I help you today?", false);
    }

    conversationHistory.forEach((msg) => {
      addMessage(msg.role, msg.content, false);
    });

    // Scroll to bottom
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  // Add message to chat UI
  function addMessage(role, content, save = true) {
    const messagesContainer = shadow.getElementById('manu-messages');
    if (!messagesContainer) return;

    const messageEl = document.createElement('div');
    messageEl.className = `manu-message manu-${role}`;

    const avatarIcon = role === 'user' ? '👤' : '🤖';
    messageEl.innerHTML = `
      <div class="manu-message-avatar">${avatarIcon}</div>
      <div class="manu-message-bubble">${escapeHtml(content)}</div>
      <div class="manu-message-time">${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
    `;

    messagesContainer.appendChild(messageEl);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    if (save) {
      conversationHistory.push({ role, content, timestamp: new Date().toISOString() });
      // Trim history
      if (conversationHistory.length > 40) {
        conversationHistory = conversationHistory.slice(-40);
      }
      chrome.runtime.sendMessage({
        type: 'SAVE_CONVERSATION_HISTORY',
        data: conversationHistory,
      });
    }
  }

  // Send message to backend
  async function sendMessage() {
    const input = shadow.getElementById('manu-message-input');
    if (!input) return;

    const content = input.value.trim();
    if (!content) return;

    // Add user message
    addMessage('user', content);
    input.value = '';

    // Set thinking state
    setEmotion('thinking');

    // Show loading
    const messagesContainer = shadow.getElementById('manu-messages');
    const loadingEl = document.createElement('div');
    loadingEl.className = 'manu-message manu-assistant manu-loading';
    loadingEl.innerHTML = `
      <div class="manu-message-avatar">🤖</div>
      <div class="manu-message-bubble">Manu is thinking...</div>
    `;
    messagesContainer.appendChild(loadingEl);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    try {
      const response = await fetch(`${mergedSettings.backendUrl}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Origin': window.location.origin,
        },
        body: JSON.stringify({
          messages: conversationHistory.slice(-20).map((m) => ({ role: m.role, content: m.content })),
          temperature: 0.7,
        }),
      });

      loadingEl.remove();

      if (!response.ok) {
        throw new Error(`Server responded with ${response.status}`);
      }

      const data = await response.json();
      const assistantContent = data.message?.content || "I'm having trouble responding right now.";

      setEmotion('happy');
      addMessage('assistant', assistantContent);
    } catch (err) {
      loadingEl.remove();
      setEmotion('sad');
      addMessage('assistant', "Sorry, I'm having trouble connecting. Please make sure the backend server is running.");
      console.error('[Manu] Chat error:', err);
    }
  }

  // Clear history button
  const clearBtn = shadow.getElementById('manu-clear-history');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      conversationHistory = [];
      chrome.runtime.sendMessage({ type: 'CLEAR_CONVERSATION_HISTORY' });
      renderConversationHistory();
      setEmotion('shy');
    });
  }

  // Settings button
  const settingsBtn = shadow.getElementById('manu-settings-btn');
  if (settingsBtn) {
    settingsBtn.addEventListener('click', () => {
      chrome.runtime.openOptionsPage();
    });
  }

  // Start animations
  startBlinkCycle();
  startEyeTracking();

  // Show welcome bubble briefly
  if (mergedSettings.showWelcomeMessage) {
    welcomeBubble.classList.remove('manu-hidden');
    setTimeout(() => {
      welcomeBubble.classList.add('manu-hidden');
    }, 3000);
  }

  // Expose Manu API globally for debugging
  window.Manu = {
    setEmotion,
    toggleChat,
    getVersion: () => '1.0.0',
  };

  console.log('[Manu] Companion initialized successfully');
}

// Utility functions
function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function getManuStyles() {
  return `
    /* Manu Companion Styles */
    #manu-avatar {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.2s ease, filter 0.2s ease;
    }

    #manu-avatar:not(.manu-dragging):active {
      transform: scale(0.95);
    }

    #manu-welcome-bubble {
      position: absolute;
      top: -40px;
      left: 50%;
      transform: translateX(-50%);
      background: #4f46e5;
      color: white;
      padding: 6px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.3s ease;
      box-shadow: 0 4px 12px rgba(79, 70, 229, 0.4);
      white-space: nowrap;
    }

    #manu-welcome-bubble.manu-hidden {
      opacity: 0;
    }

    #manu-welcome-bubble:not(.manu-hidden) {
      opacity: 1;
    }

    /* Chat Panel */
    #manu-chat-panel {
      position: absolute;
      top: 0;
      left: 0;
      width: 320px;
      height: 450px;
      background: #ffffff;
      border-radius: 16px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      transform-origin: top right;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      z-index: 2147483647;
    }

    #manu-chat-panel.manu-hidden {
      display: none;
    }

    /* Chat Header */
    .manu-chat-header {
      background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
      color: white;
      padding: 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .manu-chat-header h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .manu-chat-close {
      background: rgba(255, 255, 255, 0.2);
      border: none;
      color: white;
      width: 32px;
      height: 32px;
      border-radius: 8px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
    }

    .manu-chat-close:hover {
      background: rgba(255, 255, 255, 0.3);
    }

    /* Messages Container */
    #manu-messages {
      flex: 1;
      overflow-y: auto;
      padding: 16px;
      background: #f8fafc;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .manu-message {
      display: flex;
      gap: 8px;
      max-width: 85%;
      animation: manu-message-fade 0.3s ease;
    }

    @keyframes manu-message-fade {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .manu-message.manu-user {
      align-self: flex-end;
      flex-direction: row-reverse;
    }

    .manu-message.manu-assistant {
      align-self: flex-start;
    }

    .manu-message-avatar {
      font-size: 20px;
      flex-shrink: 0;
    }

    .manu-message-bubble {
      padding: 10px 14px;
      border-radius: 12px;
      font-size: 14px;
      line-height: 1.5;
    }

    .manu-message.manu-user .manu-message-bubble {
      background: #4f46e5;
      color: white;
      border-bottom-right-radius: 4px;
    }

    .manu-message.manu-assistant .manu-message-bubble {
      background: #ffffff;
      color: #1e293b;
      border: 1px solid #e2e8f0;
      border-bottom-left-radius: 4px;
    }

    .manu-message-time {
      font-size: 11px;
      color: #94a3b8;
      margin-top: 4px;
    }

    .manu-message.manu-user .manu-message-time {
      text-align: right;
    }

    .manu-message.manu-loading .manu-message-bubble {
      background: #f1f5f9;
      color: #64748b;
      font-style: italic;
    }

    /* Chat Input */
    .manu-chat-input-area {
      padding: 12px;
      background: #ffffff;
      border-top: 1px solid #e2e8f0;
      display: flex;
      gap: 8px;
    }

    #manu-message-input {
      flex: 1;
      padding: 10px 14px;
      border: 1px solid #e2e8f0;
      border-radius: 20px;
      font-size: 14px;
      font-family: inherit;
      outline: none;
    }

    #manu-message-input:focus {
      border-color: #4f46e5;
      box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1);
    }

    #manu-send-btn {
      padding: 10px 16px;
      background: #4f46e5;
      color: white;
      border: none;
      border-radius: 20px;
      cursor: pointer;
      font-size: 14px;
      font-weight: 600;
    }

    #manu-send-btn:hover {
      background: #4338ca;
    }

    #manu-send-btn:active {
      transform: scale(0.95);
    }

    /* Chat Footer Actions */
    .manu-chat-footer {
      padding: 12px;
      background: #f8fafc;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .manu-chat-action {
      background: none;
      border: none;
      color: #64748b;
      cursor: pointer;
      font-size: 12px;
      padding: 6px 12px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .manu-chat-action:hover {
      background: #e2e8f0;
      color: #475569;
    }

    /* SVG Character Animations */
    .manu-avatar svg {
      width: 100%;
      height: 100%;
      display: block;
    }

    /* Eye animations */
    .manu-pupil {
      transition: transform 0.1s ease;
    }

    /* Emotion classes */
    .manu-idle .manu-mouth { transform: scale(1, 0.6); }
    .manu-happy .manu-mouth { transform: scale(1.3, 1.2); }
    .manu-excited .manu-mouth { transform: scale(1.4, 1.4); }
    .manu-sad .manu-mouth { transform: scale(1, -0.6); }
    .manu-angry .manu-mouth { transform: scale(0.8, 0.4); transform-origin: center; }
    .manu-surprised .manu-mouth { transform: scale(0.9, 0.9); }
    .manu-thinking .manu-mouth { transform: scale(0.8, 0.5); }
    .manu-sarcastic .manu-mouth { transform: scale(1, 0.5); }
    .manu-sleepy .manu-mouth { transform: scale(0.9, 0.4); }
    .manu-shy .manu-mouth { transform: scale(0.8, 0.6); }
    .manu-confident .manu-mouth { transform: scale(1.2, 0.8); }

    /* Blink animation */
    .manu-blink .manu-eye-lid {
      transform: scaleY(0);
      transition: transform 0.1s ease;
    }

    /* Speaking animation */
    .manu-speaking .manu-mouth {
      animation: manu-speak 0.3s infinite alternate;
    }

    @keyframes manu-speak {
      from { transform: scale(1, 0.6); }
      to { transform: scale(1.2, 1); }
    }

    /* Reduced motion support */
    @media (prefers-reduced-motion: reduce) {
      .manu-avatar {
        transition: none !important;
        animation: none !important;
      }
      .manu-pupil {
        transition: none !important;
      }
    }
  `;
}

function getManuSVG() {
  return `
    <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <!-- Flame hair gradient: deep purple -> violet -> cyan -->
        <linearGradient id="manu-hair-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#7e22ce" />
          <stop offset="40%" stop-color="#a855f7" />
          <stop offset="70%" stop-color="#6366f1" />
          <stop offset="100%" stop-color="#06b6d4" />
        </linearGradient>
        <!-- Face glow gradient -->
        <radialGradient id="manu-face-glow" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.9" />
          <stop offset="100%" stop-color="#f8fafc" stop-opacity="0" />
        </radialGradient>
        <!-- Body gradient: dark slate -->
        <linearGradient id="manu-body-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#1e293b" />
          <stop offset="100%" stop-color="#0f172a" />
        </linearGradient>
        <!-- Eye gradient: bright blue iris -->
        <radialGradient id="manu-eye-gradient" cx="35%" cy="35%" r="65%">
          <stop offset="0%" stop-color="#bfdbfe" />
          <stop offset="40%" stop-color="#3b82f6" />
          <stop offset="100%" stop-color="#1d4ed8" />
        </radialGradient>
        <!-- Glow filter for chest light -->
        <filter id="manu-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <!-- Soft shadow filter -->
        <filter id="manu-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feOffset dx="0" dy="2" result="offsetblur" />
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.3" />
          </feComponentTransfer>
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <!-- Head Group -->
      <g id="manu-head">
        <!-- Flame-shaped hair (big, stylized like reference) -->
        <path d="M 92 14 Q 104 0 116 14 Q 130 22 136 36 Q 142 52 138 66 Q 132 60 125 54 Q 118 48 110 44 Q 104 40 100 38 Q 96 40 88 44 Q 80 48 74 54 Q 68 60 62 66 Q 58 52 64 36 Q 74 22 88 14 Q 98 4 92 14 Z"
              fill="url(#manu-hair-gradient)" />
        <!-- Hair shine highlight -->
        <path d="M 100 20 Q 110 12 120 22 Q 124 28 122 36 Q 118 32 112 28 Q 106 24 100 22 Q 94 24 88 28 Q 82 32 78 36 Q 76 28 80 22 Q 88 14 94 20 Q 100 18 100 20 Z"
              fill="#ffffff" opacity="0.15" />

        <!-- Face outline -->
        <ellipse cx="100" cy="94" rx="47" ry="54" fill="#f8fafc" stroke="#334155" stroke-width="2.5" />
        <!-- Face inner glow -->
        <ellipse cx="100" cy="88" rx="36" ry="40" fill="url(#manu-face-glow)" />

        <!-- Headphones: headband -->
        <path d="M 44 74 Q 100 54 156 74" fill="none" stroke="#1e293b" stroke-width="12" stroke-linecap="round" />
        <path d="M 44 74 Q 100 54 156 74" fill="none" stroke="#334155" stroke-width="4" stroke-linecap="round" />

        <!-- Headphones: ear cups -->
        <g filter="url(#manu-shadow)">
          <circle cx="54" cy="86" r="22" fill="#0f172a" stroke="#475569" stroke-width="2" />
          <circle cx="54" cy="86" r="18" fill="#1e293b" />
          <circle cx="54" cy="86" r="11" fill="#22d3ee" opacity="0.9" />
          <circle cx="54" cy="86" r="5" fill="#ffffff" opacity="0.6" />
        </g>
        <g filter="url(#manu-shadow)">
          <circle cx="146" cy="86" r="22" fill="#0f172a" stroke="#475569" stroke-width="2" />
          <circle cx="146" cy="86" r="18" fill="#1e293b" />
          <circle cx="146" cy="86" r="11" fill="#22d3ee" opacity="0.9" />
          <circle cx="146" cy="86" r="5" fill="#ffffff" opacity="0.6" />
        </g>

        <!-- Eyes Group -->
        <g id="manu-eyes">
          <!-- Left Eye -->
          <g class="manu-eye" id="manu-left-eye" transform="translate(76, 90)">
            <circle cx="0" cy="0" r="18" fill="url(#manu-eye-gradient)" stroke="#0f172a" stroke-width="2.5" />
            <circle class="manu-pupil" cx="0" cy="0" r="8" fill="#020617" />
            <circle cx="5" cy="-5" r="5" fill="white" opacity="0.95" />
            <circle cx="3" cy="-7" r="3" fill="white" opacity="0.7" />
          </g>

          <!-- Right Eye -->
          <g class="manu-eye" id="manu-right-eye" transform="translate(124, 90)">
            <circle cx="0" cy="0" r="18" fill="url(#manu-eye-gradient)" stroke="#0f172a" stroke-width="2.5" />
            <circle class="manu-pupil" cx="0" cy="0" r="8" fill="#020617" />
            <circle cx="5" cy="-5" r="5" fill="white" opacity="0.95" />
            <circle cx="3" cy="-7" r="3" fill="white" opacity="0.7" />
          </g>

          <!-- Eye Lids (for blink / sleepy) -->
          <path class="manu-eye-lid" d="M 64 90 Q 76 86 88 90 Q 100 94 112 90 Q 124 86 136 90"
                fill="none" stroke="#f8fafc" stroke-width="16" stroke-linecap="round" />
        </g>

        <!-- Eyebrows -->
        <path d="M 70 70 Q 80 64 90 70" fill="none" stroke="#1e293b" stroke-width="3.5" stroke-linecap="round" id="manu-brow-left" />
        <path d="M 110 70 Q 120 64 130 70" fill="none" stroke="#1e293b" stroke-width="3.5" stroke-linecap="round" id="manu-brow-right" />

        <!-- Mouth -->
        <path class="manu-mouth" d="M 93 114 Q 100 120 107 114" fill="none" stroke="#ef4444" stroke-width="4.5" stroke-linecap="round" />

        <!-- Cheeks -->
        <ellipse cx="74" cy="106" rx="8" ry="6" fill="#f472b6" opacity="0.45" />
        <ellipse cx="126" cy="106" rx="8" ry="6" fill="#f472b6" opacity="0.45" />
      </g>

      <!-- Body -->
      <g id="manu-body" transform="translate(0, 24)">
        <!-- Torso -->
        <ellipse cx="100" cy="144" rx="40" ry="36" fill="url(#manu-body-gradient)" />
        <!-- Glowing chest light -->
        <circle cx="100" cy="134" r="16" fill="#22d3ee" filter="url(#manu-glow)" />
        <circle cx="100" cy="134" r="10" fill="#ffffff" opacity="0.95" />
        <circle cx="100" cy="134" r="5" fill="#ffffff" opacity="1" />

        <!-- Arms -->
        <path d="M 66 128 Q 46 134 40 152" fill="none" stroke="#334155" stroke-width="9" stroke-linecap="round" />
        <path d="M 134 128 Q 154 134 160 152" fill="none" stroke="#334155" stroke-width="9" stroke-linecap="round" />

        <!-- Hands -->
        <circle cx="40" cy="152" r="8" fill="#475569" />
        <circle cx="160" cy="152" r="8" fill="#475569" />
      </g>

      <!-- Feet -->
      <ellipse cx="88" cy="190" rx="15" ry="8" fill="#1e293b" />
      <ellipse cx="112" cy="190" rx="15" ry="8" fill="#1e293b" />
    </svg>
  `;
}

function getChatPanelHTML() {
  return `
    <div class="manu-chat-header">
      <h2>🤖 Manu</h2>
      <button class="manu-chat-close" title="Close"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
    </div>
    <div id="manu-messages" class="manu-messages"></div>
    <div class="manu-chat-input-area">
      <input type="text" id="manu-message-input" placeholder="Message Manu..." maxlength="2000" />
      <button id="manu-send-btn">Send</button>
    </div>
    <div class="manu-chat-footer">
      <button class="manu-chat-action" id="manu-clear-history" title="Clear History">
        🗑️ Clear
      </button>
      <button class="manu-chat-action" id="manu-settings-btn" title="Settings">
        ⚙️ Settings
      </button>
    </div>
  `;
}