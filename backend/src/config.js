'use strict';

const fs = require('fs');
const path = require('path');

function loadEnv() {
  const envPath = path.join(__dirname, '..', '.env');
  const examplePath = path.join(__dirname, '..', '.env.example');

  if (!fs.existsSync(envPath)) {
    if (fs.existsSync(examplePath)) {
      console.warn('[WARNING] .env file not found. Copy .env.example to .env and configure it.');
    }
    return {};
  }

  const envContent = fs.readFileSync(envPath, 'utf-8');
  const env = {};

  for (const line of envContent.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();
    env[key] = value;
  }

  return env;
}

const env = loadEnv();

const config = {
  xai: {
    apiKey: env.XAI_API_KEY || '',
    model: env.XAI_MODEL || 'grok-beta',
    baseUrl: env.XAI_API_BASE_URL || 'https://api.x.ai/v1',
  },
  server: {
    port: parseInt(env.PORT || '8787', 10),
    host: env.HOST || '127.0.0.1',
  },
  security: {
    allowedOrigins: (env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),
    allowAnyExtensionOrigin: env.ALLOW_ANY_EXTENSION_ORIGIN === 'true',
  },
  rateLimit: {
    windowMs: parseInt(env.RATE_LIMIT_WINDOW_MS || '60000', 10),
    maxRequests: parseInt(env.RATE_LIMIT_MAX_REQUESTS || '30', 10),
  },
  request: {
    timeoutMs: parseInt(env.REQUEST_TIMEOUT_MS || '30000', 10),
    maxMessageSize: parseInt(env.MAX_MESSAGE_SIZE || '2000', 10),
    maxContextMessages: parseInt(env.MAX_CONTEXT_MESSAGES || '20', 10),
  },
};

module.exports = config;