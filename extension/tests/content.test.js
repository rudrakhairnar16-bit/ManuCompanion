'use strict';

/**
 * Manu Companion - Extension Component Tests
 * Directly imports and tests mascot.js, markdown.js, and styles.js.
 */

const { test } = require('node:test');
const assert = require('node:assert');
const {
  EMOTIONS,
  ANIMATION_STATES,
  VALID_EMOTION_NAMES,
  getManuNovaSVG,
  applyMascotEmotion,
  parseEmotionFromReply,
} = require('../components/mascot');
const {
  parseMarkdownBlocks,
  tokenizeInline,
  highlightCodeTokens,
  renderMessageContent,
} = require('../components/markdown');
const { getManuGlassStyles } = require('../components/styles');
const {
  stripMarkdownForSpeech,
  detectUtteranceLang,
  pickBestVoice,
  isSpeechSynthesisSupported,
  getSpeechRecognitionCtor,
} = require('../components/voice');

function createMockDocument() {
  const makeNode = (tagName) => ({
    tagName,
    className: '',
    textContent: '',
    children: [],
    style: {},
    attributes: {},
    listeners: {},
    classList: {
      add() {},
      remove() {},
    },
    appendChild(child) {
      this.children.push(child);
      return child;
    },
    setAttribute(k, v) {
      this.attributes[k] = String(v);
    },
    addEventListener(evt, fn) {
      this.listeners[evt] = fn;
    },
  });

  return {
    createElement: makeNode,
    createTextNode(text) {
      return { nodeType: 3, textContent: String(text) };
    },
  };
}

test('EMOTIONS - all 11 emotion states plus idle are defined', () => {
  assert.strictEqual(VALID_EMOTION_NAMES.length, 11);
  const required = [
    'happy', 'excited', 'sad', 'angry', 'surprised',
    'curious', 'thinking', 'sarcastic', 'sleepy', 'shy', 'confident',
  ];
  required.forEach((name) => {
    assert.ok(EMOTIONS[name], `${name} emotion should be defined`);
    assert.ok(ANIMATION_STATES[name], `${name} animation state should be mapped`);
    assert.ok(EMOTIONS[name].browLeft && EMOTIONS[name].browRight && EMOTIONS[name].mouth);
  });
});

test('getManuNovaSVG - renders Manu Nova arms, legs, visor, crest, eyes, and mouth with unique IDs', () => {
  const floatSvg = getManuNovaSVG('float');
  const headerSvg = getManuNovaSVG('header');
  assert.ok(floatSvg.includes('manu-crest-float'));
  assert.ok(headerSvg.includes('manu-crest-header'));
  assert.ok(floatSvg.includes('class="manu-arm-left"'));
  assert.ok(floatSvg.includes('class="manu-arm-right"'));
  assert.ok(floatSvg.includes('class="manu-leg-left"'));
  assert.ok(floatSvg.includes('class="manu-leg-right"'));
  assert.ok(floatSvg.includes('class="manu-brow-left"'));
  assert.ok(floatSvg.includes('class="manu-mouth"'));
  assert.ok(floatSvg.includes('class="manu-visor-code"'));
});

test('applyMascotEmotion - updates SVG elements, arms, legs, and arc eyes across all mounted mascots', () => {
  const makeMockEl = () => ({
    attrs: {},
    style: {},
    setAttribute(k, v) {
      this.attrs[k] = v;
    },
  });

  const collections = {
    '.manu-brow-left': [makeMockEl()],
    '.manu-brow-right': [makeMockEl()],
    '.manu-mouth': [makeMockEl()],
    '.manu-cheek': [makeMockEl()],
    '.manu-visor-code': [makeMockEl()],
    '.manu-aura': [makeMockEl()],
    '.manu-arm-left': [makeMockEl()],
    '.manu-arm-right': [makeMockEl()],
    '.manu-leg-left': [makeMockEl()],
    '.manu-leg-right': [makeMockEl()],
    '.manu-eye-core': [makeMockEl()],
    '.manu-eye-halo': [makeMockEl()],
    '.manu-eye-open': [makeMockEl()],
    '.manu-eye-arc': [makeMockEl()],
    '.manu-eye-lid': [makeMockEl()],
  };

  const mockShadow = {
    querySelectorAll: (sel) => collections[sel] || [],
  };

  applyMascotEmotion(mockShadow, 'thinking');
  assert.strictEqual(collections['.manu-visor-code'][0].attrs.opacity, '1');
  assert.strictEqual(collections['.manu-mouth'][0].attrs.d, EMOTIONS.thinking.mouth);
  assert.strictEqual(collections['.manu-arm-right'][0].attrs.transform, EMOTIONS.thinking.armRight);

  applyMascotEmotion(mockShadow, 'happy');
  assert.strictEqual(collections['.manu-eye-open'][0].attrs.opacity, '0');
  assert.strictEqual(collections['.manu-eye-arc'][0].attrs.opacity, '1');
  assert.strictEqual(collections['.manu-arm-left'][0].attrs.transform, EMOTIONS.happy.armLeft);
  assert.strictEqual(collections['.manu-leg-left'][0].attrs.transform, EMOTIONS.happy.legLeft);
});

test('parseEmotionFromReply - extracts valid tag or infers coding/question mood', () => {
  assert.deepStrictEqual(
    parseEmotionFromReply('[EMOTION:sarcastic] Oh, another missing semicolon.'),
    { emotion: 'sarcastic', text: 'Oh, another missing semicolon.' }
  );
  assert.deepStrictEqual(
    parseEmotionFromReply('[EMOTION:unknown] Hello!'),
    { emotion: 'happy', text: 'Hello!' }
  );
  assert.deepStrictEqual(
    parseEmotionFromReply('Try this:\n```js\nconst x = 1;\n```'),
    { emotion: 'confident', text: 'Try this:\n```js\nconst x = 1;\n```' }
  );
  assert.deepStrictEqual(
    parseEmotionFromReply('Want me to refactor that?'),
    { emotion: 'curious', text: 'Want me to refactor that?' }
  );
});

test('markdown - parses fenced code blocks and tokenizes inline markdown', () => {
  const blocks = parseMarkdownBlocks('Here is **bold** and `code`:\n```js\nconst a = 42;\n```\nDone.');
  assert.strictEqual(blocks.length, 3);
  assert.strictEqual(blocks[0].type, 'text');
  assert.strictEqual(blocks[1].type, 'code');
  assert.strictEqual(blocks[1].lang, 'js');
  assert.strictEqual(blocks[1].content, 'const a = 42;');
  assert.strictEqual(blocks[2].type, 'text');

  const inline = tokenizeInline('Use `const` for **safety**');
  assert.deepStrictEqual(inline, [
    { type: 'text', value: 'Use ' },
    { type: 'code', value: 'const' },
    { type: 'text', value: ' for ' },
    { type: 'bold', value: 'safety' },
  ]);
});

test('markdown - highlights code keywords, strings, comments, and numbers', () => {
  const tokens = highlightCodeTokens('const n = "hi" // note\n42');
  assert.ok(tokens.some((t) => t.type === 'keyword' && t.value === 'const'));
  assert.ok(tokens.some((t) => t.type === 'string' && t.value === '"hi"'));
  assert.ok(tokens.some((t) => t.type === 'comment' && t.value === '// note'));
  assert.ok(tokens.some((t) => t.type === 'number' && t.value === '42'));
});

test('markdown - renderMessageContent creates safe DOM nodes without executing HTML tags', () => {
  const doc = createMockDocument();
  const root = doc.createElement('div');
  renderMessageContent(root, '<script>alert(1)</script>\n```py\nprint("ok")\n```', doc);

  assert.strictEqual(root.children[0].tagName, 'p');
  assert.strictEqual(root.children[0].children[0].textContent, '<script>alert(1)</script>');
  assert.strictEqual(root.children[1].className, 'manu-code-block');
  assert.strictEqual(root.children[1].children[0].children[0].textContent, 'py');
  assert.strictEqual(root.children[1].children[0].children[1].textContent, 'Copy');
});

test('styles - includes Apple Liquid Glass rules, light/dark themes, and reduced motion', () => {
  const css = getManuGlassStyles();
  assert.ok(css.includes('backdrop-filter: blur(28px)'));
  assert.ok(css.includes(':host([data-theme="light"])'));
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'));
  assert.ok(css.includes('.manu-code-block'));
});

test('content script & manifest - CWS compliance, visible Off button, and no restricted openOptionsPage call', () => {
  const fs = require('fs');
  const path = require('path');
  const contentSource = fs.readFileSync(path.join(__dirname, '..', 'content.js'), 'utf8');
  assert.strictEqual(contentSource.includes('openOptionsPage'), false);
  assert.ok(contentSource.includes("type: 'OPEN_SETTINGS'"));
  assert.ok(contentSource.includes('id="manu-hide-site"'));
  assert.ok(contentSource.includes('<span>Off</span>'));
  assert.ok(contentSource.includes('e.stopPropagation()'));

  assert.ok(contentSource.includes('pointerdown'));

  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'manifest.json'), 'utf8'));
  assert.strictEqual(manifest.manifest_version, 3);
  assert.deepStrictEqual(manifest.permissions, ['storage', 'activeTab']);
  assert.deepStrictEqual(manifest.host_permissions, ['https://manu-companion-backend.vercel.app/*']);
  assert.ok(manifest.content_scripts[0].js.includes('components/voice.js'));
});

test('voice - strips markdown/code blocks cleanly for natural speech', () => {
  const spoken = stripMarkdownForSpeech('Here is **bold** `code`:\n```js\nconst x = 1;\n```\nDone!');
  assert.strictEqual(spoken.includes('```'), false);
  assert.strictEqual(spoken.includes('const x'), false);
  assert.ok(spoken.includes('bold code'));
  assert.ok(spoken.includes('Arre waah'));
});

test('voice - detects Devanagari and Hinglish replies to select authentic Indian voices', () => {
  const voices = [
    { name: 'Microsoft Madhur Online (Natural) - Hindi (India)', lang: 'hi-IN' },
    { name: 'Microsoft Prabhat Online (Natural) - English (India)', lang: 'en-IN' },
  ];
  assert.strictEqual(detectUtteranceLang('नमस्ते भाई!', 'en-IN', voices), 'hi-IN');
  assert.strictEqual(detectUtteranceLang('Arre waah boss, code mast hai!', 'en-IN', voices), 'en-IN');
  assert.strictEqual(detectUtteranceLang('Arre bhai dekho!', 'hi-IN', voices), 'hi-IN');
  assert.strictEqual(detectUtteranceLang('Arre bhai!', 'en-IN', [voices[0]]), 'hi-IN');
});

test('voice - ranks Indian male voices first for desi-uncle and natural female voices for warm', () => {
  const voices = [
    { name: 'Microsoft Zira Desktop', lang: 'en-US', localService: true },
    { name: 'Microsoft Aria Online (Natural) - English (United States)', lang: 'en-US', localService: false },
    { name: 'Microsoft Madhur Online (Natural) - Hindi (India)', lang: 'hi-IN', localService: false },
    { name: 'Microsoft Prabhat Online (Natural) - English (India)', lang: 'en-IN', localService: false },
    { name: 'Microsoft Neerja Online (Natural) - English (India)', lang: 'en-IN', localService: false },
  ];
  assert.strictEqual(
    pickBestVoice(voices, 'en-IN', 'desi-uncle').name,
    'Microsoft Prabhat Online (Natural) - English (India)'
  );
  assert.strictEqual(
    pickBestVoice(voices, 'hi-IN', 'desi-uncle').name,
    'Microsoft Madhur Online (Natural) - Hindi (India)'
  );
  assert.strictEqual(
    pickBestVoice(voices, 'en-US', 'warm').name,
    'Microsoft Aria Online (Natural) - English (United States)'
  );
  assert.strictEqual(isSpeechSynthesisSupported(null), false);
  assert.strictEqual(getSpeechRecognitionCtor({}), null);
  assert.strictEqual(
    isSpeechSynthesisSupported({ speechSynthesis: {}, SpeechSynthesisUtterance: function () {} }),
    true
  );
});
