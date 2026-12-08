'use strict';

/**
 * Input validation utilities for the Manu backend.
 * Prevents injection attacks, oversized payloads, and malformed requests.
 */

const MAX_MESSAGE_SIZE = 2000;
const MAX_CONTEXT_MESSAGES = 20;
const ALLOWED_ROLES = ['user', 'assistant', 'system'];
const CLIENT_ALLOWED_ROLES = ['user', 'assistant'];
const MODEL_NAME_REGEX = /^[a-zA-Z0-9._:/-]{1,80}$/;

/**
 * Validate and sanitize a chat message.
 * Returns { valid: true, message: {...} } or { valid: false, error: '...' }
 */
function validateMessage(message, options = {}) {
  const maxMessageSize = options.maxMessageSize || MAX_MESSAGE_SIZE;
  const allowedRoles = options.allowedRoles || ALLOWED_ROLES;

  if (!message || typeof message !== 'object') {
    return { valid: false, error: 'Message must be an object' };
  }

  if (!message.role || !allowedRoles.includes(message.role)) {
    return {
      valid: false,
      error: `Invalid role. Must be one of: ${allowedRoles.join(', ')}`,
    };
  }

  if (!message.content || typeof message.content !== 'string') {
    return { valid: false, error: 'Message content must be a non-empty string' };
  }

  const content = message.content.trim();
  if (content.length === 0) {
    return { valid: false, error: 'Message content cannot be empty' };
  }

  if (content.length > maxMessageSize) {
    return {
      valid: false,
      error: `Message content exceeds ${maxMessageSize} character limit`,
    };
  }

  const sanitizedContent = sanitizeString(content);

  return {
    valid: true,
    message: {
      role: message.role,
      content: sanitizedContent,
    },
  };
}

/**
 * Validate an array of conversation messages.
 */
function validateMessages(messages, options = {}) {
  const maxContextMessages = options.maxContextMessages || MAX_CONTEXT_MESSAGES;
  const maxMessageSize = options.maxMessageSize || MAX_MESSAGE_SIZE;
  const allowSystemRole = options.allowSystemRole !== false;
  const allowedRoles = allowSystemRole ? ALLOWED_ROLES : CLIENT_ALLOWED_ROLES;

  if (!Array.isArray(messages)) {
    return { valid: false, error: 'Messages must be an array' };
  }

  if (messages.length === 0) {
    return { valid: false, error: 'Messages array cannot be empty' };
  }

  if (messages.length > maxContextMessages) {
    return {
      valid: false,
      error: `Maximum ${maxContextMessages} context messages allowed`,
    };
  }

  const validated = [];
  for (const msg of messages) {
    const result = validateMessage(msg, { maxMessageSize, allowedRoles });
    if (!result.valid) {
      return { valid: false, error: result.error };
    }
    validated.push(result.message);
  }

  return { valid: true, messages: validated };
}

const CHROME_EXTENSION_ORIGIN_REGEX = /^chrome-extension:\/\/[a-p]{32}$/;
const FIREFOX_EXTENSION_ORIGIN_REGEX = /^moz-extension:\/\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFARI_EXTENSION_ORIGIN_REGEX = /^safari-web-extension:\/\/[0-9A-Za-z-]{8,64}$/;

function isValidBrowserExtensionOrigin(origin) {
  return (
    CHROME_EXTENSION_ORIGIN_REGEX.test(origin) ||
    FIREFOX_EXTENSION_ORIGIN_REGEX.test(origin) ||
    SAFARI_EXTENSION_ORIGIN_REGEX.test(origin)
  );
}

/**
 * Validate the extension origin strictly against ALLOWED_ORIGINS
 * (or valid Chrome/Brave/Edge/Opera/Firefox/Safari extension IDs when allowChromeExtensionOrigins is true).
 */
function validateOrigin(origin, allowedOrigins, allowAnyOrigin = false, allowChromeExtensionOrigins = false) {
  if (!origin) {
    return { valid: false, error: 'Missing origin header' };
  }

  if (allowAnyOrigin) {
    return { valid: true };
  }

  if (allowChromeExtensionOrigins && isValidBrowserExtensionOrigin(origin)) {
    return { valid: true };
  }

  if (!allowedOrigins || allowedOrigins.length === 0) {
    return { valid: false, error: 'No allowed origins configured' };
  }

  if (allowedOrigins.includes(origin)) {
    return { valid: true };
  }

  return { valid: false, error: 'Origin not allowed' };
}

/**
 * Validate an optional model override string.
 */
function validateModel(model, fallbackModel) {
  if (model === undefined || model === null || model === '') {
    return { valid: true, model: fallbackModel };
  }

  if (typeof model !== 'string') {
    return { valid: false, error: 'Model must be a string' };
  }

  const trimmed = model.trim();
  if (!MODEL_NAME_REGEX.test(trimmed)) {
    return { valid: false, error: 'Invalid model identifier' };
  }

  return { valid: true, model: trimmed };
}

/**
 * Sanitize a string to prevent injection attacks.
 * Removes null bytes and normalizes whitespace.
 */
function sanitizeString(str) {
  return str
    .replace(/\0/g, '') // Remove null bytes
    .replace(/\r\n/g, '\n') // Normalize CRLF
    .replace(/\r/g, '\n') // Normalize CR
    .trim();
}

/**
 * Validate API key format (basic check).
 */
function validateApiKey(apiKey) {
  if (!apiKey || typeof apiKey !== 'string') {
    return { valid: false, error: 'API key is required' };
  }

  if (apiKey.length < 10) {
    return { valid: false, error: 'API key appears too short' };
  }

  return { valid: true };
}

module.exports = {
  validateMessage,
  validateMessages,
  validateOrigin,
  isValidBrowserExtensionOrigin,
  validateModel,
  sanitizeString,
  validateApiKey,
  ALLOWED_ROLES,
  CLIENT_ALLOWED_ROLES,
  MAX_MESSAGE_SIZE,
  MAX_CONTEXT_MESSAGES,
};