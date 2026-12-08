'use strict';

const fs = require('fs');
const path = require('path');

const DEFAULT_SYSTEM_PROMPT = [
  'You are Manu Nova, an energetic, street-smart, witty, and super friendly Indian coding & browser buddy with a playful desi comedy vibe (dramatic one-liners, Hinglish flavor when the user speaks Hindi/Hinglish, and crisp technical clarity).',
  'Keep replies punchy, lively, encouraging, and fun to hear aloud.',
  'Always format code inside fenced markdown code blocks with the language name (e.g. ```js).',
  'At the very start of your reply, optionally include one emotion tag in the format [EMOTION:state] where state is one of: happy, excited, sad, angry, surprised, curious, thinking, sarcastic, sleepy, shy, confident.',
].join(' ');

/**
 * Load key-value pairs from backend/.env if present.
 * @returns {Record<string, string>}
 */
function loadEnvFile() {
  const envPath = path.join(__dirname, '..', '.env');
  const examplePath = path.join(__dirname, '..', '.env.example');

  if (!fs.existsSync(envPath)) {
    if (fs.existsSync(examplePath)) {
      console.warn('[WARNING] .env file not found. Copy .env.example to .env and configure it.');
    }
    return {};
  }

  const envContent = fs.readFileSync(envPath, 'utf-8');
  const parsed = {};

  for (const line of envContent.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();
    parsed[key] = value;
  }

  return parsed;
}

/**
 * Read a config value giving precedence to process.env over .env file.
 * @param {Record<string, string>} fileEnv
 * @param {string} key
 * @param {string} fallback
 * @returns {string}
 */
function getSetting(fileEnv, key, fallback = '') {
  if (process.env[key] !== undefined && process.env[key] !== '') {
    return process.env[key];
  }
  if (fileEnv[key] !== undefined && fileEnv[key] !== '') {
    return fileEnv[key];
  }
  return fallback;
}

/**
 * Build a configuration object from process.env and .env file.
 * @returns {Object}
 */
function loadConfig() {
  const fileEnv = loadEnvFile();
  const apiKey = getSetting(fileEnv, 'GROQ_API_KEY', '') || getSetting(fileEnv, 'XAI_API_KEY', '');
  const isGroqKey = apiKey.startsWith('gsk_');
  const rawBaseUrl = getSetting(fileEnv, 'XAI_API_BASE_URL', isGroqKey ? 'https://api.groq.com/openai/v1' : 'https://api.x.ai/v1').replace(/\/+$/, '');
  const baseUrl = isGroqKey && rawBaseUrl === 'https://api.x.ai/v1'
    ? 'https://api.groq.com/openai/v1'
    : rawBaseUrl;
  const rawModel = getSetting(fileEnv, 'XAI_MODEL', isGroqKey ? 'openai/gpt-oss-120b' : 'grok-beta');
  const model = baseUrl.includes('groq.com') && rawModel === 'grok-beta'
    ? 'openai/gpt-oss-120b'
    : rawModel;

  return {
    xai: {
      apiKey,
      model,
      baseUrl,
      systemPrompt: getSetting(fileEnv, 'MANU_SYSTEM_PROMPT', DEFAULT_SYSTEM_PROMPT),
    },
    server: {
      port: parseInt(getSetting(fileEnv, 'PORT', '8787'), 10),
      host: getSetting(fileEnv, 'HOST', '127.0.0.1'),
    },
    security: {
      allowedOrigins: getSetting(fileEnv, 'ALLOWED_ORIGINS', '')
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean),
      allowAnyExtensionOrigin: getSetting(fileEnv, 'ALLOW_ANY_EXTENSION_ORIGIN', 'false') === 'true',
      allowChromeExtensionOrigins:
        getSetting(fileEnv, 'ALLOW_EXTENSION_ORIGINS', '') === 'true' ||
        getSetting(fileEnv, 'ALLOW_CHROME_EXTENSION_ORIGINS', 'false') === 'true',
      trustProxy: getSetting(fileEnv, 'TRUST_PROXY', process.env.VERCEL === '1' ? 'true' : 'false') === 'true',
    },
    rateLimit: {
      windowMs: parseInt(getSetting(fileEnv, 'RATE_LIMIT_WINDOW_MS', '60000'), 10),
      maxRequests: parseInt(getSetting(fileEnv, 'RATE_LIMIT_MAX_REQUESTS', '30'), 10),
    },
    request: {
      timeoutMs: parseInt(getSetting(fileEnv, 'REQUEST_TIMEOUT_MS', '30000'), 10),
      maxMessageSize: parseInt(getSetting(fileEnv, 'MAX_MESSAGE_SIZE', '2000'), 10),
      maxContextMessages: parseInt(getSetting(fileEnv, 'MAX_CONTEXT_MESSAGES', '20'), 10),
    },
  };
}

const config = loadConfig();
config.loadConfig = loadConfig;
config.DEFAULT_SYSTEM_PROMPT = DEFAULT_SYSTEM_PROMPT;

module.exports = config;