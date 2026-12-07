'use strict';

/**
 * Input validation utilities for the Manu backend.
 * Prevents injection attacks, oversized payloads, and malformed requests.
 */

const MAX_MESSAGE_SIZE = 2000;
const MAX_CONTEXT_MESSAGES = 20;
const ALLOWED_ROLES = ['user', 'assistant', 'system'];

/**
 * Validate and sanitize a chat message.
 * Returns { valid: true, message: {...} } or { valid: false, error: '...' }
 */
function validateMessage(message) {
  if (!message || typeof message !== 'object') {
    return { valid: false, error: 'Message must be an object' };
  }

  if (!message.role || !ALLOWED_ROLES.includes(message.role)) {
    return {
      valid: false,
      error: `Invalid role. Must be one of: ${ALLOWED_ROLES.join(', ')}`,
    };
  }

  if (!message.content || typeof message.content !== 'string') {
    return { valid: false, error: 'Message content must be a non-empty string' };
  }

  const content = message.content.trim();
  if (content.length === 0) {
    return { valid: false, error: 'Message content cannot be empty' };
  }

  if (content.length > MAX_MESSAGE_SIZE) {
    return {
      valid: false,
      error: `Message content exceeds ${MAX_MESSAGE_SIZE} character limit`,
    };
  }

  // Strip potentially dangerous content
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
function validateMessages(messages) {
  if (!Array.isArray(messages)) {
    return { valid: false, error: 'Messages must be an array' };
  }

  if (messages.length === 0) {
    return { valid: false, error: 'Messages array cannot be empty' };
  }

  if (messages.length > MAX_CONTEXT_MESSAGES) {
    return {
      valid: false,
      error: `Maximum ${MAX_CONTEXT_MESSAGES} context messages allowed`,
    };
  }

  const validated = [];
  for (const msg of messages) {
    const result = validateMessage(msg);
    if (!result.valid) {
      return { valid: false, error: result.error };
    }
    validated.push(result.message);
  }

  return { valid: true, messages: validated };
}

/**
 * Validate the extension origin for security.
 */
function validateOrigin(origin, allowedOrigins, allowAnyOrigin = false) {
  if (!origin) {
    return { valid: false, error: 'Missing origin header' };
  }

  if (allowAnyOrigin) {
    return { valid: true };
  }

  if (!allowedOrigins || allowedOrigins.length === 0) {
    return { valid: false, error: 'No allowed origins configured' };
  }

  if (allowedOrigins.includes(origin)) {
    return { valid: true };
  }

  // Check if origin matches chrome-extension pattern
  if (origin.startsWith('chrome-extension://') && allowedOrigins.some((o) => o.startsWith('chrome-extension://'))) {
    return { valid: true };
  }

  return { valid: false, error: 'Origin not allowed' };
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
  sanitizeString,
  validateApiKey,
  ALLOWED_ROLES,
  MAX_MESSAGE_SIZE,
  MAX_CONTEXT_MESSAGES,
};