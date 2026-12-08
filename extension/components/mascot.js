'use strict';

/**
 * Manu Nova Mascot System
 * Apple Liquid Glass cyber-companion SVG with full arms/hands/legs/feet,
 * 11 vivid emotion states, and reply emotion parser.
 */
(function (root) {
  const EMOTIONS = {
    idle: {
      eyeState: 'open',
      mouthState: 'smile',
      eyebrowState: 'neutral',
      bodyState: 'neutral',
      eyeMode: 'open',
      eyeColor: '#22d3ee',
      eyeScaleY: 1,
      cheekOpacity: 0.25,
      visorCode: false,
      browLeft: 'M 68 68 Q 78 64 88 68',
      browRight: 'M 112 68 Q 122 64 132 68',
      mouth: 'M 90 107 Q 100 114 110 107',
      armLeft: 'rotate(0 66 138)',
      armRight: 'rotate(0 134 138)',
      legLeft: 'rotate(0 84 166)',
      legRight: 'rotate(0 116 166)',
    },
    happy: {
      eyeState: 'arc',
      mouthState: 'big-smile',
      eyebrowState: 'raised',
      bodyState: 'happy',
      eyeMode: 'arc-up',
      eyeColor: '#22d3ee',
      eyeScaleY: 1,
      cheekOpacity: 0.6,
      visorCode: false,
      browLeft: 'M 68 62 Q 78 56 88 62',
      browRight: 'M 112 62 Q 122 56 132 62',
      mouth: 'M 86 105 Q 100 121 114 105',
      armLeft: 'rotate(42 66 138)',
      armRight: 'rotate(-42 134 138)',
      legLeft: 'rotate(8 84 166)',
      legRight: 'rotate(-8 116 166)',
    },
    excited: {
      eyeState: 'wide',
      mouthState: 'open-smile',
      eyebrowState: 'raised',
      bodyState: 'excited',
      eyeMode: 'arc-up',
      eyeColor: '#38bdf8',
      eyeScaleY: 1.15,
      cheekOpacity: 0.72,
      visorCode: false,
      browLeft: 'M 67 59 Q 78 51 89 59',
      browRight: 'M 111 59 Q 122 51 133 59',
      mouth: 'M 87 104 Q 100 124 113 104 Z',
      armLeft: 'rotate(65 66 138)',
      armRight: 'rotate(-65 134 138)',
      legLeft: 'rotate(14 84 166)',
      legRight: 'rotate(-14 116 166)',
    },
    sad: {
      eyeState: 'sad',
      mouthState: 'frown',
      eyebrowState: 'worried',
      bodyState: 'sad',
      eyeMode: 'open',
      eyeColor: '#60a5fa',
      eyeScaleY: 0.78,
      cheekOpacity: 0.15,
      visorCode: false,
      browLeft: 'M 68 70 Q 78 66 88 60',
      browRight: 'M 112 60 Q 122 66 132 70',
      mouth: 'M 90 114 Q 100 105 110 114',
      armLeft: 'rotate(-14 66 138)',
      armRight: 'rotate(14 134 138)',
      legLeft: 'rotate(-4 84 166)',
      legRight: 'rotate(4 116 166)',
    },
    angry: {
      eyeState: 'narrow',
      mouthState: 'straight',
      eyebrowState: 'angry',
      bodyState: 'angry',
      eyeMode: 'open',
      eyeColor: '#f87171',
      eyeScaleY: 0.62,
      cheekOpacity: 0.35,
      visorCode: false,
      browLeft: 'M 68 62 Q 78 67 88 73',
      browRight: 'M 112 73 Q 122 67 132 62',
      mouth: 'M 89 111 L 111 111',
      armLeft: 'rotate(24 66 138)',
      armRight: 'rotate(-24 134 138)',
      legLeft: 'rotate(6 84 166)',
      legRight: 'rotate(-6 116 166)',
    },
    surprised: {
      eyeState: 'wide',
      mouthState: 'o',
      eyebrowState: 'raised',
      bodyState: 'surprised',
      eyeMode: 'open',
      eyeColor: '#22d3ee',
      eyeScaleY: 1.22,
      cheekOpacity: 0.35,
      visorCode: false,
      browLeft: 'M 68 57 Q 78 50 88 57',
      browRight: 'M 112 57 Q 122 50 132 57',
      mouth: 'M 95 110 A 5 6 0 1 0 105 110 A 5 6 0 1 0 95 110',
      armLeft: 'rotate(50 66 138)',
      armRight: 'rotate(-50 134 138)',
      legLeft: 'rotate(10 84 166)',
      legRight: 'rotate(-10 116 166)',
    },
    curious: {
      eyeState: 'looking-side',
      mouthState: 'small-smile',
      eyebrowState: 'raised',
      bodyState: 'curious',
      eyeMode: 'open',
      eyeColor: '#22d3ee',
      eyeScaleY: 1.05,
      cheekOpacity: 0.3,
      visorCode: false,
      browLeft: 'M 68 67 Q 78 65 88 67',
      browRight: 'M 112 60 Q 122 54 132 62',
      mouth: 'M 92 109 Q 100 112 108 107',
      armLeft: 'rotate(8 66 138)',
      armRight: 'rotate(-36 134 138)',
      legLeft: 'rotate(0 84 166)',
      legRight: 'rotate(-6 116 166)',
    },
    thinking: {
      eyeState: 'looking-up',
      mouthState: 'straight',
      eyebrowState: 'raised',
      bodyState: 'thinking',
      eyeMode: 'open',
      eyeColor: '#818cf8',
      eyeScaleY: 0.85,
      cheekOpacity: 0.2,
      visorCode: true,
      browLeft: 'M 68 67 Q 78 65 88 67',
      browRight: 'M 112 60 Q 122 55 132 62',
      mouth: 'M 92 110 Q 100 109 108 107',
      armLeft: 'rotate(-10 66 138)',
      armRight: 'rotate(78 134 138)',
      legLeft: 'rotate(0 84 166)',
      legRight: 'rotate(0 116 166)',
    },
    sarcastic: {
      eyeState: 'half-closed',
      mouthState: 'smirk',
      eyebrowState: 'one-raised',
      bodyState: 'sarcastic',
      eyeMode: 'open',
      eyeColor: '#c084fc',
      eyeScaleY: 0.56,
      cheekOpacity: 0.25,
      visorCode: false,
      browLeft: 'M 68 68 Q 78 68 88 68',
      browRight: 'M 112 60 Q 122 54 132 62',
      mouth: 'M 90 110 Q 102 113 112 105',
      armLeft: 'rotate(20 66 138)',
      armRight: 'rotate(12 134 138)',
      legLeft: 'rotate(4 84 166)',
      legRight: 'rotate(4 116 166)',
    },
    sleepy: {
      eyeState: 'half-closed',
      mouthState: 'small-smile',
      eyebrowState: 'neutral',
      bodyState: 'sleepy',
      eyeMode: 'arc-down',
      eyeColor: '#94a3b8',
      eyeScaleY: 1,
      cheekOpacity: 0.2,
      visorCode: false,
      browLeft: 'M 68 72 Q 78 72 88 72',
      browRight: 'M 112 72 Q 122 72 132 72',
      mouth: 'M 95 110 Q 100 113 105 110',
      armLeft: 'rotate(-18 66 138)',
      armRight: 'rotate(18 134 138)',
      legLeft: 'rotate(-6 84 166)',
      legRight: 'rotate(6 116 166)',
    },
    shy: {
      eyeState: 'looking-down',
      mouthState: 'small-smile',
      eyebrowState: 'neutral',
      bodyState: 'shy',
      eyeMode: 'open',
      eyeColor: '#22d3ee',
      eyeScaleY: 0.86,
      cheekOpacity: 0.9,
      visorCode: false,
      browLeft: 'M 68 68 Q 78 65 88 66',
      browRight: 'M 112 66 Q 122 65 132 68',
      mouth: 'M 93 109 Q 100 113 107 109',
      armLeft: 'rotate(-24 66 138)',
      armRight: 'rotate(24 134 138)',
      legLeft: 'rotate(-8 84 166)',
      legRight: 'rotate(8 116 166)',
    },
    confident: {
      eyeState: 'confident',
      mouthState: 'smile',
      eyebrowState: 'raised',
      bodyState: 'confident',
      eyeMode: 'open',
      eyeColor: '#22d3ee',
      eyeScaleY: 0.92,
      cheekOpacity: 0.35,
      visorCode: true,
      browLeft: 'M 68 63 Q 78 59 88 63',
      browRight: 'M 112 63 Q 122 59 132 63',
      mouth: 'M 88 107 Q 100 116 112 106',
      armLeft: 'rotate(28 66 138)',
      armRight: 'rotate(-28 134 138)',
      legLeft: 'rotate(5 84 166)',
      legRight: 'rotate(-5 116 166)',
    },
  };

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

  const VALID_EMOTION_NAMES = Object.keys(EMOTIONS).filter((k) => k !== 'idle');

  /**
   * Render the Manu Nova Apple Liquid Glass SVG mascot with arms, hands, legs, and feet.
   * @param {string} [idPrefix='main'] - Unique prefix for SVG <defs> IDs when mounted multiple times
   * @returns {string}
   */
  function getManuNovaSVG(idPrefix = 'main') {
    const p = String(idPrefix || 'main').replace(/[^a-zA-Z0-9_-]/g, '');
    return `
      <svg viewBox="0 0 200 205" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Manu Nova mascot">
        <defs>
          <linearGradient id="manu-crest-${p}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#8b5cf6" />
            <stop offset="55%" stop-color="#6366f1" />
            <stop offset="100%" stop-color="#06b6d4" />
          </linearGradient>
          <linearGradient id="manu-shell-${p}" x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="55%" stop-color="#e2e8f0" />
            <stop offset="100%" stop-color="#94a3b8" />
          </linearGradient>
          <linearGradient id="manu-visor-${p}" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#0f172a" />
            <stop offset="100%" stop-color="#020617" />
          </linearGradient>
          <radialGradient id="manu-core-${p}" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stop-color="#e0f2fe" />
            <stop offset="55%" stop-color="#38bdf8" />
            <stop offset="100%" stop-color="#7c3aed" />
          </radialGradient>
          <filter id="manu-glow-${p}" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="manu-shadow-${p}" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="#020617" flood-opacity="0.38" />
          </filter>
        </defs>

        <!-- Ambient floor aura -->
        <ellipse class="manu-aura" cx="100" cy="196" rx="44" ry="6.5" fill="#22d3ee" opacity="0.24" />

        <g class="manu-body-group" filter="url(#manu-shadow-${p})">
          <!-- Left Leg & Foot -->
          <g class="manu-leg-left">
            <path d="M 80 162 L 75 180" stroke="url(#manu-shell-${p})" stroke-width="12" stroke-linecap="round" />
            <ellipse cx="73" cy="186" rx="12" ry="7" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5" />
            <ellipse cx="72" cy="184" rx="6" ry="2.5" fill="url(#manu-shell-${p})" opacity="0.85" />
          </g>

          <!-- Right Leg & Foot -->
          <g class="manu-leg-right">
            <path d="M 120 162 L 125 180" stroke="url(#manu-shell-${p})" stroke-width="12" stroke-linecap="round" />
            <ellipse cx="127" cy="186" rx="12" ry="7" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5" />
            <ellipse cx="128" cy="184" rx="6" ry="2.5" fill="url(#manu-shell-${p})" opacity="0.85" />
          </g>

          <!-- Left Arm & Hand -->
          <g class="manu-arm-left">
            <path d="M 68 138 Q 48 143 40 156" fill="none" stroke="url(#manu-shell-${p})" stroke-width="11" stroke-linecap="round" />
            <circle cx="43" cy="152" r="4.5" fill="none" stroke="#22d3ee" stroke-width="2" />
            <circle cx="38" cy="158" r="8.5" fill="url(#manu-shell-${p})" stroke="#ffffff" stroke-opacity="0.85" stroke-width="1.2" />
          </g>

          <!-- Right Arm & Hand -->
          <g class="manu-arm-right">
            <path d="M 132 138 Q 152 143 160 156" fill="none" stroke="url(#manu-shell-${p})" stroke-width="11" stroke-linecap="round" />
            <circle cx="157" cy="152" r="4.5" fill="none" stroke="#22d3ee" stroke-width="2" />
            <circle cx="162" cy="158" r="8.5" fill="url(#manu-shell-${p})" stroke="#ffffff" stroke-opacity="0.85" stroke-width="1.2" />
          </g>

          <!-- Torso -->
          <path d="M 69 135 Q 100 129 131 135 L 123 166 Q 100 174 77 166 Z"
                fill="url(#manu-shell-${p})" stroke="#ffffff" stroke-opacity="0.75" stroke-width="1.5" />
          <!-- Chest Core -->
          <circle cx="100" cy="151" r="10.5" fill="#0f172a" opacity="0.22" />
          <circle class="manu-chest-core" cx="100" cy="151" r="7" fill="url(#manu-core-${p})" filter="url(#manu-glow-${p})" />

          <!-- Floating Code Spark -->
          <text class="manu-code-spark" x="163" y="132" fill="#22d3ee" font-size="13"
                font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-weight="700"
                filter="url(#manu-glow-${p})" opacity="0.9">&lt;/&gt;</text>

          <!-- Flame Crest -->
          <path d="M 100 7 C 110 17 117 15 118 27 C 126 31 126 41 120 47 C 110 43 90 43 80 47 C 74 41 74 31 82 27 C 83 15 90 17 100 7 Z"
                fill="url(#manu-crest-${p})" filter="url(#manu-glow-${p})" />

          <!-- Ear-Pods -->
          <path d="M 38 71 L 32 55 L 48 65 Z" fill="url(#manu-shell-${p})" stroke="#ffffff" stroke-opacity="0.6" />
          <path d="M 162 71 L 168 55 L 152 65 Z" fill="url(#manu-shell-${p})" stroke="#ffffff" stroke-opacity="0.6" />
          <rect x="28" y="75" width="16" height="34" rx="8" fill="url(#manu-shell-${p})" stroke="#ffffff" stroke-opacity="0.7" />
          <circle cx="36" cy="92" r="4.5" fill="#22d3ee" filter="url(#manu-glow-${p})" />
          <rect x="156" y="75" width="16" height="34" rx="8" fill="url(#manu-shell-${p})" stroke="#ffffff" stroke-opacity="0.7" />
          <circle cx="164" cy="92" r="4.5" fill="#22d3ee" filter="url(#manu-glow-${p})" />

          <!-- Frosted Pearl Capsule Head -->
          <rect x="42" y="37" width="116" height="100" rx="46"
                fill="url(#manu-shell-${p})" stroke="#ffffff" stroke-opacity="0.85" stroke-width="1.8" />
          <path d="M 68 45 Q 100 38 132 45" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.85" />

          <!-- Obsidian OLED Visor -->
          <rect x="52" y="50" width="96" height="74" rx="34"
                fill="url(#manu-visor-${p})" stroke="#334155" stroke-width="1.5" />
          <path d="M 64 58 Q 100 52 134 60 Q 108 65 64 58 Z" fill="#ffffff" opacity="0.1" />

          <!-- Coding Visor Overlay -->
          <g class="manu-visor-code" opacity="0">
            <line x1="65" y1="67" x2="90" y2="67" stroke="#38bdf8" stroke-width="1.5" stroke-linecap="round" opacity="0.4" />
            <line x1="108" y1="73" x2="134" y2="73" stroke="#818cf8" stroke-width="1.5" stroke-linecap="round" opacity="0.4" />
            <line x1="68" y1="99" x2="94" y2="99" stroke="#22d3ee" stroke-width="1.5" stroke-linecap="round" opacity="0.35" />
          </g>

          <!-- Cheeks -->
          <ellipse class="manu-cheek manu-cheek-left" cx="68" cy="101" rx="6.5" ry="3.8" fill="#f472b6" opacity="0.25" />
          <ellipse class="manu-cheek manu-cheek-right" cx="132" cy="101" rx="6.5" ry="3.8" fill="#f472b6" opacity="0.25" />

          <!-- Dynamic Eyebrows -->
          <path class="manu-brow-left" d="M 68 68 Q 78 64 88 68" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" opacity="0.92" />
          <path class="manu-brow-right" d="M 112 68 Q 122 64 132 68" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" opacity="0.92" />

          <!-- OLED Eyes (open irises + arc expressions) -->
          <g class="manu-eyes">
            <g class="manu-eye-wrap" transform="translate(78, 86)">
              <g class="manu-eye-lid">
                <g class="manu-eye-open">
                  <ellipse class="manu-eye-halo" cx="0" cy="0" rx="12" ry="13" fill="#22d3ee" opacity="0.2" />
                  <g class="manu-pupil">
                    <ellipse class="manu-eye-core" cx="0" cy="0" rx="9" ry="11.5" fill="#22d3ee" filter="url(#manu-glow-${p})" />
                    <circle cx="3" cy="-3.5" r="3" fill="#ffffff" opacity="0.92" />
                  </g>
                </g>
                <path class="manu-eye-arc" d="M -9 2 Q 0 -9 9 2" fill="none" stroke="#22d3ee" stroke-width="4" stroke-linecap="round" opacity="0" filter="url(#manu-glow-${p})" />
              </g>
            </g>
            <g class="manu-eye-wrap" transform="translate(122, 86)">
              <g class="manu-eye-lid">
                <g class="manu-eye-open">
                  <ellipse class="manu-eye-halo" cx="0" cy="0" rx="12" ry="13" fill="#22d3ee" opacity="0.2" />
                  <g class="manu-pupil">
                    <ellipse class="manu-eye-core" cx="0" cy="0" rx="9" ry="11.5" fill="#22d3ee" filter="url(#manu-glow-${p})" />
                    <circle cx="3" cy="-3.5" r="3" fill="#ffffff" opacity="0.92" />
                  </g>
                </g>
                <path class="manu-eye-arc" d="M -9 2 Q 0 -9 9 2" fill="none" stroke="#22d3ee" stroke-width="4" stroke-linecap="round" opacity="0" filter="url(#manu-glow-${p})" />
              </g>
            </g>
          </g>

          <!-- Digital Mouth -->
          <path class="manu-mouth" d="M 90 107 Q 100 114 110 107"
                fill="none" stroke="#22d3ee" stroke-width="3" stroke-linecap="round" filter="url(#manu-glow-${p})" />
        </g>
      </svg>
    `;
  }

  /**
   * Apply full SVG visual traits (eyes, brows, mouth, arms, legs, aura) for all mounted Manu Nova SVGs.
   * @param {ShadowRoot|Document|Element} rootEl
   * @param {string} emotionName
   */
  function applyMascotEmotion(rootEl, emotionName) {
    const spec = EMOTIONS[emotionName] || EMOTIONS.idle;
    if (!rootEl || typeof rootEl.querySelectorAll !== 'function') return;

    rootEl.querySelectorAll('.manu-brow-left').forEach((el) => {
      el.setAttribute('d', spec.browLeft);
      el.setAttribute('stroke', spec.eyeColor);
    });
    rootEl.querySelectorAll('.manu-brow-right').forEach((el) => {
      el.setAttribute('d', spec.browRight);
      el.setAttribute('stroke', spec.eyeColor);
    });
    rootEl.querySelectorAll('.manu-mouth').forEach((el) => {
      el.setAttribute('d', spec.mouth);
      el.setAttribute('stroke', spec.eyeColor);
      el.setAttribute('fill', emotionName === 'excited' ? spec.eyeColor : 'none');
    });
    rootEl.querySelectorAll('.manu-cheek').forEach((el) => {
      el.setAttribute('opacity', String(spec.cheekOpacity));
    });
    rootEl.querySelectorAll('.manu-visor-code').forEach((el) => {
      el.setAttribute('opacity', spec.visorCode ? '1' : '0');
    });
    rootEl.querySelectorAll('.manu-aura').forEach((el) => {
      el.setAttribute('fill', spec.eyeColor);
    });
    rootEl.querySelectorAll('.manu-arm-left').forEach((el) => {
      el.setAttribute('transform', spec.armLeft);
    });
    rootEl.querySelectorAll('.manu-arm-right').forEach((el) => {
      el.setAttribute('transform', spec.armRight);
    });
    rootEl.querySelectorAll('.manu-leg-left').forEach((el) => {
      el.setAttribute('transform', spec.legLeft);
    });
    rootEl.querySelectorAll('.manu-leg-right').forEach((el) => {
      el.setAttribute('transform', spec.legRight);
    });

    const isArcUp = spec.eyeMode === 'arc-up';
    const isArcDown = spec.eyeMode === 'arc-down';
    const showArc = isArcUp || isArcDown;

    rootEl.querySelectorAll('.manu-eye-core').forEach((el) => {
      el.setAttribute('fill', spec.eyeColor);
    });
    rootEl.querySelectorAll('.manu-eye-halo').forEach((el) => {
      el.setAttribute('fill', spec.eyeColor);
    });
    rootEl.querySelectorAll('.manu-eye-open').forEach((el) => {
      el.setAttribute('opacity', showArc ? '0' : '1');
    });
    rootEl.querySelectorAll('.manu-eye-arc').forEach((el) => {
      el.setAttribute('d', isArcDown ? 'M -9 -2 Q 0 6 9 -2' : 'M -9 3 Q 0 -9 9 3');
      el.setAttribute('stroke', spec.eyeColor);
      el.setAttribute('opacity', showArc ? '1' : '0');
    });
    rootEl.querySelectorAll('.manu-eye-lid').forEach((el) => {
      el.style.transform = `scaleY(${showArc ? 1 : spec.eyeScaleY})`;
    });
  }

  /**
   * Extract optional leading [EMOTION:<name>] tag and choose a matching mascot emotion.
   * @param {string} rawText
   * @returns {{ emotion: string, text: string }}
   */
  function parseEmotionFromReply(rawText) {
    const input = typeof rawText === 'string' ? rawText.trim() : '';
    const match = input.match(/^\[EMOTION:([a-zA-Z_-]+)\]\s*/);

    if (match) {
      const candidate = match[1].toLowerCase();
      const cleaned = input.slice(match[0].length).trim();
      if (EMOTIONS[candidate]) {
        return { emotion: candidate, text: cleaned || input };
      }
      return { emotion: 'happy', text: cleaned || input };
    }

    if (input.includes('```')) {
      return { emotion: 'confident', text: input };
    }
    if (input.endsWith('?')) {
      return { emotion: 'curious', text: input };
    }
    return { emotion: 'happy', text: input };
  }

  const exported = {
    EMOTIONS,
    ANIMATION_STATES,
    VALID_EMOTION_NAMES,
    getManuNovaSVG,
    applyMascotEmotion,
    parseEmotionFromReply,
  };

  root.ManuMascot = exported;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
