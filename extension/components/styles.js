'use strict';

/**
 * Apple Liquid Glass Shadow DOM Stylesheet
 * Self-contained inside Shadow DOM to guarantee zero CSS leakage to/from webpages.
 */
(function (root) {
  function getManuGlassStyles() {
    return `
      :host {
        all: initial;
        display: block;
        --manu-glass-bg: rgba(18, 22, 34, 0.78);
        --manu-glass-header: rgba(24, 29, 44, 0.72);
        --manu-glass-surface: rgba(255, 255, 255, 0.06);
        --manu-glass-surface-hover: rgba(255, 255, 255, 0.12);
        --manu-glass-border: rgba(255, 255, 255, 0.16);
        --manu-glass-specular: rgba(255, 255, 255, 0.22);
        --manu-text: #f8fafc;
        --manu-text-muted: rgba(248, 250, 252, 0.62);
        --manu-input-bg: rgba(8, 11, 20, 0.58);
        --manu-assistant-bg: rgba(255, 255, 255, 0.08);
        --manu-code-bg: rgba(6, 9, 17, 0.86);
        --manu-code-header: rgba(255, 255, 255, 0.05);
        --manu-shadow: 0 28px 70px rgba(2, 6, 23, 0.58), inset 0 1px 0 var(--manu-glass-specular);
        --manu-accent-a: #7c3aed;
        --manu-accent-b: #06b6d4;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Segoe UI", Roboto, sans-serif;
        color: var(--manu-text);
      }

      :host([data-theme="light"]) {
        --manu-glass-bg: rgba(248, 250, 252, 0.82);
        --manu-glass-header: rgba(255, 255, 255, 0.78);
        --manu-glass-surface: rgba(15, 23, 42, 0.05);
        --manu-glass-surface-hover: rgba(15, 23, 42, 0.1);
        --manu-glass-border: rgba(15, 23, 42, 0.12);
        --manu-glass-specular: rgba(255, 255, 255, 0.85);
        --manu-text: #0f172a;
        --manu-text-muted: rgba(15, 23, 42, 0.6);
        --manu-input-bg: rgba(255, 255, 255, 0.78);
        --manu-assistant-bg: rgba(255, 255, 255, 0.72);
        --manu-code-bg: #0f172a;
        --manu-code-header: #1e293b;
        --manu-shadow: 0 24px 60px rgba(15, 23, 42, 0.2), inset 0 1px 0 var(--manu-glass-specular);
      }

      *, *::before, *::after {
        box-sizing: border-box;
      }

      .manu-root {
        position: relative;
        width: 100%;
        height: 100%;
      }

      /* ---- Avatar ---- */
      #manu-avatar {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: grab;
        touch-action: none;
        user-select: none;
        border-radius: 50%;
        transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), filter 0.25s ease;
        filter: drop-shadow(0 12px 24px rgba(6, 182, 212, 0.24));
      }

      #manu-avatar:hover {
        transform: translateY(-2px) scale(1.04);
        filter: drop-shadow(0 14px 30px rgba(124, 58, 237, 0.4));
      }

      #manu-avatar.manu-dragging {
        cursor: grabbing;
        transform: scale(1.06);
      }

      #manu-avatar.manu-clicked {
        transform: scale(0.92);
      }

      #manu-avatar.manu-idle svg .manu-body-group {
        animation: manu-float 3.8s ease-in-out infinite;
      }

      .manu-arm-left,
      .manu-arm-right,
      .manu-leg-left,
      .manu-leg-right {
        transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .manu-header-mascot {
        width: 40px;
        height: 40px;
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid var(--manu-glass-border);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        overflow: hidden;
      }

      .manu-header-mascot svg {
        width: 36px;
        height: 36px;
        display: block;
      }

      @keyframes manu-float {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-4px); }
      }

      #manu-avatar svg {
        width: 100%;
        height: 100%;
        display: block;
      }

      .manu-pupil {
        transition: transform 0.12s ease-out;
      }

      .manu-eye-lid {
        transform-origin: center;
        transition: transform 0.14s ease-in-out;
      }

      #manu-avatar.manu-is-blinking .manu-eye-lid,
      .manu-header-mascot.manu-is-blinking .manu-eye-lid {
        transform: scaleY(0.08) !important;
      }

      #manu-avatar.manu-speaking .manu-mouth,
      .manu-header-mascot.manu-speaking .manu-mouth {
        animation: manu-speak 0.28s infinite alternate ease-in-out;
        transform-origin: 100px 109px;
      }

      @keyframes manu-speak {
        from { transform: scaleY(0.8); }
        to { transform: scaleY(1.3); }
      }

      /* ---- Welcome Pill ---- */
      #manu-welcome-bubble {
        position: absolute;
        bottom: calc(100% + 10px);
        right: 0;
        background: var(--manu-glass-bg);
        backdrop-filter: blur(22px) saturate(180%);
        -webkit-backdrop-filter: blur(22px) saturate(180%);
        color: var(--manu-text);
        border: 1px solid var(--manu-glass-border);
        box-shadow: var(--manu-shadow);
        padding: 8px 14px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 600;
        white-space: nowrap;
        pointer-events: none;
        opacity: 1;
        transform: translateY(0);
        transition: opacity 0.28s ease, transform 0.28s ease;
      }

      #manu-welcome-bubble.manu-hidden {
        opacity: 0;
        transform: translateY(6px);
      }

      /* ---- Apple Liquid Glass Chat Panel ---- */
      #manu-chat-panel {
        position: fixed;
        width: 392px;
        max-width: calc(100vw - 24px);
        height: 560px;
        max-height: calc(100vh - 32px);
        background: var(--manu-glass-bg);
        backdrop-filter: blur(28px) saturate(185%);
        -webkit-backdrop-filter: blur(28px) saturate(185%);
        border: 1px solid var(--manu-glass-border);
        border-radius: 26px;
        box-shadow: var(--manu-shadow);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        z-index: 2147483647;
        opacity: 1;
        transform: scale(1) translateY(0);
        transition: opacity 0.24s cubic-bezier(0.22, 1, 0.36, 1), transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
      }

      #manu-chat-panel.manu-hidden {
        display: none;
        opacity: 0;
        transform: scale(0.96) translateY(8px);
      }

      /* ---- Header ---- */
      .manu-chat-header {
        background: var(--manu-glass-header);
        border-bottom: 1px solid var(--manu-glass-border);
        padding: 14px 18px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }

      .manu-header-brand {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }

      .manu-status-dot {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: #22d3ee;
        box-shadow: 0 0 10px rgba(34, 211, 238, 0.85);
        flex-shrink: 0;
      }

      .manu-header-titles {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }

      .manu-chat-header h2 {
        margin: 0;
        font-size: 15px;
        font-weight: 700;
        letter-spacing: -0.25px;
        color: var(--manu-text);
      }

      .manu-emotion-pill {
        font-size: 11px;
        color: var(--manu-text-muted);
        text-transform: capitalize;
      }

      .manu-header-actions {
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .manu-icon-btn {
        background: var(--manu-glass-surface);
        border: 1px solid var(--manu-glass-border);
        color: var(--manu-text);
        width: 32px;
        height: 32px;
        border-radius: 50%;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 14px;
        transition: background 0.18s ease, transform 0.18s ease;
      }

      .manu-icon-btn:hover {
        background: var(--manu-glass-surface-hover);
        transform: scale(1.06);
      }

      .manu-icon-btn.manu-voice-on {
        color: #22d3ee;
        border-color: rgba(34, 211, 238, 0.45);
        background: rgba(34, 211, 238, 0.14);
      }

      .manu-msg-meta {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-top: 4px;
        padding: 0 4px;
      }

      .manu-msg-speak {
        background: none;
        border: none;
        padding: 0 4px;
        color: var(--manu-text-muted);
        cursor: pointer;
        font-size: 11px;
        line-height: 1;
        border-radius: 6px;
        transition: color 0.15s ease, background 0.15s ease;
      }

      .manu-msg-speak:hover {
        color: #22d3ee;
        background: var(--manu-glass-surface);
      }

      .manu-mic-btn {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        border: 1px solid var(--manu-glass-border);
        background: var(--manu-glass-surface);
        color: var(--manu-text);
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        transition: background 0.18s ease, border-color 0.18s ease, transform 0.15s ease;
      }

      .manu-mic-btn:hover {
        background: var(--manu-glass-surface-hover);
        border-color: rgba(34, 211, 238, 0.55);
      }

      .manu-mic-btn.manu-listening {
        background: rgba(34, 211, 238, 0.22);
        border-color: #22d3ee;
        color: #22d3ee;
        animation: manu-mic-pulse 1.1s ease-in-out infinite;
      }

      @keyframes manu-mic-pulse {
        0%, 100% { box-shadow: 0 0 0 0 rgba(34, 211, 238, 0.45); }
        50% { box-shadow: 0 0 0 7px rgba(34, 211, 238, 0); }
      }

      .manu-off-btn {
        background: rgba(248, 113, 113, 0.16);
        border: 1px solid rgba(248, 113, 113, 0.38);
        color: #fca5a5;
        height: 30px;
        padding: 0 10px;
        border-radius: 999px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 11.5px;
        font-weight: 700;
        transition: background 0.18s ease, transform 0.18s ease;
      }

      .manu-off-btn:hover {
        background: rgba(248, 113, 113, 0.28);
        transform: scale(1.04);
      }

      :host([data-theme="light"]) .manu-off-btn {
        color: #b91c1c;
        background: rgba(239, 68, 68, 0.12);
        border-color: rgba(239, 68, 68, 0.35);
      }

      /* ---- Messages ---- */
      #manu-messages {
        flex: 1;
        overflow-y: auto;
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      #manu-messages::-webkit-scrollbar {
        width: 5px;
      }
      #manu-messages::-webkit-scrollbar-thumb {
        background: rgba(148, 163, 184, 0.28);
        border-radius: 999px;
      }

      .manu-message {
        display: flex;
        flex-direction: column;
        max-width: 90%;
        animation: manu-msg-in 0.24s cubic-bezier(0.22, 1, 0.36, 1);
      }

      @keyframes manu-msg-in {
        from { opacity: 0; transform: translateY(8px); }
        to { opacity: 1; transform: translateY(0); }
      }

      .manu-message.manu-user {
        align-self: flex-end;
        align-items: flex-end;
      }

      .manu-message.manu-assistant {
        align-self: flex-start;
        align-items: flex-start;
      }

      .manu-message-bubble {
        padding: 11px 14px;
        border-radius: 18px;
        font-size: 13.5px;
        line-height: 1.55;
        word-break: break-word;
      }

      .manu-message.manu-user .manu-message-bubble {
        background: linear-gradient(135deg, #7c3aed 0%, #2563eb 100%);
        color: #ffffff;
        border-bottom-right-radius: 6px;
        box-shadow: 0 8px 22px rgba(124, 58, 237, 0.32);
      }

      .manu-message.manu-assistant .manu-message-bubble {
        background: var(--manu-assistant-bg);
        color: var(--manu-text);
        border: 1px solid var(--manu-glass-border);
        border-bottom-left-radius: 6px;
      }

      .manu-message.manu-error .manu-message-bubble {
        border-color: rgba(248, 113, 113, 0.45);
      }

      .manu-message-time {
        font-size: 10.5px;
        color: var(--manu-text-muted);
        margin-top: 4px;
        padding: 0 4px;
      }

      /* ---- Markdown & Coding Blocks ---- */
      .manu-md-p {
        margin: 0 0 8px 0;
      }
      .manu-md-p:last-child {
        margin-bottom: 0;
      }
      .manu-md-list {
        margin: 4px 0 8px 0;
        padding-left: 18px;
      }
      .manu-md-list:last-child {
        margin-bottom: 0;
      }
      .manu-md-list li {
        margin: 2px 0;
      }
      .manu-inline-code {
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 12px;
        padding: 1.5px 5px;
        border-radius: 6px;
        background: rgba(6, 182, 212, 0.16);
        border: 1px solid rgba(6, 182, 212, 0.24);
      }

      .manu-code-block {
        margin: 8px 0;
        border-radius: 14px;
        overflow: hidden;
        background: var(--manu-code-bg);
        border: 1px solid rgba(255, 255, 255, 0.14);
        color: #e2e8f0;
      }
      .manu-code-block:first-child { margin-top: 2px; }
      .manu-code-block:last-child { margin-bottom: 2px; }

      .manu-code-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 6px 10px;
        background: var(--manu-code-header);
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        font-size: 11px;
        color: #94a3b8;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      }

      .manu-copy-btn {
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.15);
        color: #f8fafc;
        border-radius: 999px;
        padding: 2px 9px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.15s ease;
      }
      .manu-copy-btn:hover {
        background: rgba(255, 255, 255, 0.2);
      }
      .manu-copy-btn.manu-copied {
        background: rgba(34, 211, 238, 0.24);
        border-color: rgba(34, 211, 238, 0.5);
        color: #67e8f9;
      }

      .manu-code-pre {
        margin: 0;
        padding: 10px 12px;
        overflow-x: auto;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 12px;
        line-height: 1.5;
      }

      .tok-keyword { color: #c084fc; font-weight: 600; }
      .tok-string { color: #86efac; }
      .tok-comment { color: #64748b; font-style: italic; }
      .tok-number { color: #fbbf24; }

      /* ---- Typing Dots ---- */
      .manu-typing-dots {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 4px;
      }
      .manu-typing-dots span {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #22d3ee;
        animation: manu-typing 1.2s infinite ease-in-out;
      }
      .manu-typing-dots span:nth-child(2) { animation-delay: 0.15s; }
      .manu-typing-dots span:nth-child(3) { animation-delay: 0.3s; }

      @keyframes manu-typing {
        0%, 80%, 100% { opacity: 0.3; transform: scale(0.75); }
        40% { opacity: 1; transform: scale(1.1); }
      }

      /* ---- Quick Prompt Chips ---- */
      .manu-quick-chips {
        padding: 8px 14px 0;
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }

      .manu-chip {
        background: var(--manu-glass-surface);
        border: 1px solid var(--manu-glass-border);
        color: var(--manu-text);
        border-radius: 999px;
        padding: 5px 10px;
        font-size: 11px;
        font-weight: 500;
        cursor: pointer;
        transition: background 0.18s ease, border-color 0.18s ease;
      }

      .manu-chip:hover {
        background: var(--manu-glass-surface-hover);
        border-color: rgba(34, 211, 238, 0.55);
      }

      /* ---- Composer ---- */
      .manu-chat-input-area {
        padding: 12px 14px 14px;
        display: flex;
        align-items: flex-end;
        gap: 8px;
      }

      #manu-message-input {
        flex: 1;
        min-height: 40px;
        max-height: 110px;
        resize: none;
        padding: 10px 14px;
        border-radius: 20px;
        border: 1px solid var(--manu-glass-border);
        background: var(--manu-input-bg);
        color: var(--manu-text);
        font-family: inherit;
        font-size: 13.5px;
        line-height: 1.4;
        outline: none;
        transition: border-color 0.18s ease, box-shadow 0.18s ease;
      }

      #manu-message-input::placeholder {
        color: var(--manu-text-muted);
      }

      #manu-message-input:focus {
        border-color: rgba(34, 211, 238, 0.7);
        box-shadow: 0 0 0 3px rgba(34, 211, 238, 0.16);
      }

      #manu-send-btn {
        height: 40px;
        padding: 0 16px;
        border: none;
        border-radius: 20px;
        background: linear-gradient(135deg, #7c3aed 0%, #06b6d4 100%);
        color: #ffffff;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 6px 18px rgba(124, 58, 237, 0.35);
        transition: transform 0.15s ease, filter 0.15s ease, opacity 0.15s ease;
        flex-shrink: 0;
      }

      #manu-send-btn:hover:not(:disabled) {
        filter: brightness(1.08);
        transform: translateY(-1px);
      }

      #manu-send-btn:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }

      /* ---- Accessibility & Reduced Motion ---- */
      button:focus-visible,
      textarea:focus-visible {
        outline: 2px solid #22d3ee;
        outline-offset: 2px;
      }

      @media (prefers-reduced-motion: reduce) {
        #manu-avatar,
        #manu-avatar.manu-idle svg .manu-body-group,
        .manu-arm-left,
        .manu-arm-right,
        .manu-leg-left,
        .manu-leg-right,
        .manu-pupil,
        .manu-eye-lid,
        #manu-chat-panel,
        .manu-message,
        #manu-welcome-bubble {
          animation: none !important;
          transition: none !important;
        }
      }

      :host([data-reduced-motion="true"]) #manu-avatar,
      :host([data-reduced-motion="true"]) #manu-avatar.manu-idle svg .manu-body-group,
      :host([data-reduced-motion="true"]) .manu-arm-left,
      :host([data-reduced-motion="true"]) .manu-arm-right,
      :host([data-reduced-motion="true"]) .manu-leg-left,
      :host([data-reduced-motion="true"]) .manu-leg-right,
      :host([data-reduced-motion="true"]) .manu-pupil,
      :host([data-reduced-motion="true"]) .manu-eye-lid,
      :host([data-reduced-motion="true"]) #manu-chat-panel,
      :host([data-reduced-motion="true"]) .manu-message,
      :host([data-reduced-motion="true"]) #manu-welcome-bubble {
        animation: none !important;
        transition: none !important;
      }
    `;
  }

  const exported = { getManuGlassStyles };
  root.ManuStyles = exported;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
