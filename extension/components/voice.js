'use strict';

/**
 * Manu Nova Voice Engine
 * Cross-browser Web Speech TTS (output), SpeechRecognition STT (mic input),
 * authentic Indian voice auto-detection (hi-IN / en-IN), and Web Audio chimes.
 */
(function (root) {
  const DEVANAGARI_REGEX = /[\u0900-\u097F]/;
  const HINGLISH_MARKERS_REGEX = /\b(arre|bhai|yaar|boss|kya|hai|hain|nahi|nhi|karo|chalo|ekdum|mast|waah|badiya|batao|samjha|theek|accha|acha|shukriya|namaste|dekho)\b/i;

  let cachedVoices = [];

  function refreshCachedVoices() {
    if (!isSpeechSynthesisSupported()) return [];
    const synth = window.speechSynthesis;
    const list = synth.getVoices ? synth.getVoices() : [];
    if (Array.isArray(list) && list.length > 0) {
      cachedVoices = list;
    }
    return cachedVoices;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    refreshCachedVoices();
    if (typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', refreshCachedVoices);
    }
  }

  /**
   * Convert markdown-rich assistant replies into expressive natural spoken text.
   * @param {string} rawText
   * @returns {string}
   */
  function stripMarkdownForSpeech(rawText) {
    let text = String(rawText || '');
    text = text.replace(/```[\s\S]*?```/g, ' Arre waah, code neeche ready hai! ');
    text = text.replace(/`([^`\n]+)`/g, '$1');
    text = text.replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1');
    text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
    text = text.replace(/^#{1,6}\s+/gm, '');
    text = text.replace(/^\s*[-*+]\s+/gm, '');
    text = text.replace(/[*_~>#]+/g, '');
    text = text.replace(/\s+/g, ' ').trim();
    return text.slice(0, 1200);
  }

  /**
   * Choose hi-IN or en-IN automatically when the reply is Hindi/Hinglish and matching voices exist.
   * @param {string} text
   * @param {string} [preferredLang='en-IN']
   * @param {Array<SpeechSynthesisVoice>} [voices]
   * @returns {string}
   */
  function detectUtteranceLang(text, preferredLang = 'en-IN', voices = []) {
    const sample = String(text || '');
    const list = Array.isArray(voices) ? voices : [];
    const hasHi = list.some((v) => String(v.lang || '').toLowerCase() === 'hi-in');
    const hasEnIn = list.some((v) => String(v.lang || '').toLowerCase() === 'en-in');

    if (DEVANAGARI_REGEX.test(sample) && hasHi) {
      return 'hi-IN';
    }
    if (HINGLISH_MARKERS_REGEX.test(sample)) {
      if (preferredLang.toLowerCase() === 'hi-in' && hasHi) return 'hi-IN';
      if (hasHi && !hasEnIn) return 'hi-IN';
      if (hasEnIn) return 'en-IN';
    }
    return preferredLang || 'en-IN';
  }

  function scoreVoice(voice, normalizedLang, baseLang, style = 'desi-uncle') {
    const name = String(voice?.name || '');
    const vLang = String(voice?.lang || '').toLowerCase();
    let score = 0;

    if (vLang === normalizedLang) score += 55;
    else if (vLang === 'en-in' || vLang === 'hi-in') score += 40;
    else if (vLang.startsWith(baseLang)) score += 20;

    if (style === 'desi-uncle') {
      // Highest priority for authentic Indian male natural/neural voices
      if (/madhur|prabhat|rishi|hemant|ravi/i.test(name)) score += 130;
      if (/online\s*\(natural\)|natural|neural/i.test(name)) score += 95;
      if (/google/i.test(name) && /hi|in/i.test(vLang)) score += 90;
      else if (/google/i.test(name)) score += 50;
      if (/hi-in|en-in/i.test(vLang)) score += 45;
      if (/david|mark|alex|daniel/i.test(name)) score += 20;
      if (/zira|aria|jenny|neerja|swara|samantha/i.test(name)) score -= 30;
    } else {
      if (/online\s*\(natural\)|natural|neural/i.test(name)) score += 120;
      else if (/google/i.test(name)) score += 85;
      else if (/neerja|swara|heera|aria|jenny|samantha|ava|serena|karen/i.test(name)) score += 65;
      else if (/zira/i.test(name)) score += 20;
    }

    if (/desktop/i.test(name)) score -= 10;
    if (voice?.localService === false) score += 12;

    return score;
  }

  /**
   * Pick the most authentic matching speech synthesis voice for language and style.
   * @param {Array<SpeechSynthesisVoice>} voices
   * @param {string} [lang='en-IN']
   * @param {'desi-uncle'|'warm'} [style='desi-uncle']
   * @returns {SpeechSynthesisVoice|null}
   */
  function pickBestVoice(voices, lang = 'en-IN', style = 'desi-uncle') {
    if (!Array.isArray(voices) || voices.length === 0) return null;
    const normalized = String(lang || 'en-IN').toLowerCase();
    const base = normalized.split('-')[0];

    const matching = style === 'desi-uncle'
      ? voices.filter((v) => {
          const vl = String(v.lang || '').toLowerCase();
          return vl === 'en-in' || vl === 'hi-in' || vl.startsWith(base);
        })
      : voices.filter((v) => String(v.lang || '').toLowerCase().startsWith(base));

    const pool = matching.length > 0 ? matching : voices;

    let best = pool[0];
    let bestScore = -Infinity;
    for (const candidate of pool) {
      const s = scoreVoice(candidate, normalized, base, style);
      if (s > bestScore) {
        bestScore = s;
        best = candidate;
      }
    }
    return best || null;
  }

  function getActiveVoiceInfo(lang = 'en-IN', style = 'desi-uncle') {
    const voices = refreshCachedVoices();
    const chosen = pickBestVoice(voices, lang, style);
    if (!chosen) return null;
    const vLang = String(chosen.lang || '');
    return {
      name: chosen.name,
      lang: vLang,
      isIndian: /hi-in|en-in/i.test(vLang) || /madhur|prabhat|rishi|hemant|ravi|neerja|swara|heera/i.test(chosen.name || ''),
    };
  }

  function isSpeechSynthesisSupported(win = typeof window !== 'undefined' ? window : null) {
    return Boolean(win && 'speechSynthesis' in win && typeof win.SpeechSynthesisUtterance === 'function');
  }

  function getSpeechRecognitionCtor(win = typeof window !== 'undefined' ? window : null) {
    if (!win) return null;
    return win.SpeechRecognition || win.webkitSpeechRecognition || null;
  }

  function playChime(kind = 'receive', volume = 0.5) {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx || volume <= 0) return;

    try {
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      const freqStart = kind === 'send' ? 523 : (kind === 'listen' ? 659 : 587);
      const freqEnd = kind === 'send' ? 659 : (kind === 'listen' ? 880 : 784);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + 0.09);

      const safeVol = Math.min(0.14, Math.max(0.01, Number(volume) * 0.12));
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(safeVol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
      setTimeout(() => {
        if (ctx.close) ctx.close().catch(() => {});
      }, 220);
    } catch (_err) {
      // Ignore autoplay blocks
    }
  }

  function speakText(rawText, options = {}) {
    if (!isSpeechSynthesisSupported()) return false;
    const spoken = stripMarkdownForSpeech(rawText);
    if (!spoken) return false;

    const synth = window.speechSynthesis;
    try {
      synth.cancel();
    } catch (_err) {
      // Ignore
    }

    const style = options.style || 'desi-uncle';
    const voices = refreshCachedVoices();
    const targetLang = detectUtteranceLang(
      spoken,
      options.lang || (style === 'desi-uncle' ? 'en-IN' : 'en-US'),
      voices
    );
    const defaultRate = style === 'desi-uncle' ? 1.06 : 1.0;
    const defaultPitch = style === 'desi-uncle' ? 0.96 : 1.12;

    const utterance = new window.SpeechSynthesisUtterance(spoken);
    utterance.lang = targetLang;
    utterance.volume = Math.min(1, Math.max(0, Number(options.volume ?? 0.75)));
    utterance.rate = Math.min(1.6, Math.max(0.7, Number(options.rate ?? defaultRate)));
    utterance.pitch = Math.min(1.5, Math.max(0.75, Number(options.pitch ?? defaultPitch)));

    const chosen = pickBestVoice(voices, targetLang, style);
    if (chosen) {
      utterance.voice = chosen;
    }

    if (typeof options.onStart === 'function') utterance.onstart = options.onStart;
    if (typeof options.onEnd === 'function') {
      utterance.onend = options.onEnd;
      utterance.onerror = options.onEnd;
    }

    synth.speak(utterance);
    return true;
  }

  function stopSpeaking() {
    if (!isSpeechSynthesisSupported()) return;
    try {
      window.speechSynthesis.cancel();
    } catch (_err) {
      // Ignore
    }
  }

  function createRecognizer(handlers = {}) {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return null;

    const recognition = new Ctor();
    recognition.lang = handlers.lang || 'en-IN';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    let finalTranscript = '';

    recognition.onstart = () => {
      finalTranscript = '';
      if (typeof handlers.onStart === 'function') handlers.onStart();
    };

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const chunk = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) {
          finalTranscript += chunk;
        } else {
          interim += chunk;
        }
      }
      if (typeof handlers.onResult === 'function') {
        handlers.onResult({ finalText: finalTranscript.trim(), interimText: interim.trim() });
      }
    };

    recognition.onerror = (event) => {
      if (typeof handlers.onError === 'function') {
        handlers.onError(event?.error || 'speech-error');
      }
    };

    recognition.onend = () => {
      if (typeof handlers.onEnd === 'function') {
        handlers.onEnd(finalTranscript.trim());
      }
    };

    return recognition;
  }

  const exported = {
    stripMarkdownForSpeech,
    detectUtteranceLang,
    pickBestVoice,
    getActiveVoiceInfo,
    isSpeechSynthesisSupported,
    getSpeechRecognitionCtor,
    playChime,
    speakText,
    stopSpeaking,
    createRecognizer,
  };

  root.ManuVoice = exported;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
