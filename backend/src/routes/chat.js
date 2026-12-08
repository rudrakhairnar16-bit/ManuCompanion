'use strict';

/**
 * Chat route for the Manu backend.
 * Proxies chat requests to xAI Grok API with security validation,
 * rate limiting, retry logic, and error handling.
 */

const {
  validateMessages,
  validateOrigin,
  validateApiKey,
  validateModel,
} = require('../utils/validator');

const TRANSIENT_STATUS_CODES = new Set([429, 500, 502, 503, 504]);

/**
 * Extract client IP without trusting X-Forwarded-For unless trustProxy is enabled.
 */
function getClientIp(request, trustProxy) {
  if (trustProxy) {
    const realIp = request.headers['x-real-ip'];
    if (realIp) return String(realIp).trim();
    if (request.headers['x-forwarded-for']) {
      const first = String(request.headers['x-forwarded-for']).split(',')[0].trim();
      if (first) return first;
    }
  }
  return request.socket?.remoteAddress || 'unknown';
}

/**
 * Create the chat route handler.
 * @param {Object} config - Backend configuration
 * @param {Object} rateLimiter - Rate limiter instance
 * @param {Function} fetch - Fetch function (injected for testing)
 */
function createChatRoute(config, rateLimiter, fetch = global.fetch) {
  return async (request, reply) => {
    const startTime = Date.now();

    try {
      // 1. Validate origin strictly
      const origin = request.headers.origin || '';
      const originValidation = validateOrigin(
        origin,
        config.security.allowedOrigins,
        config.security.allowAnyExtensionOrigin,
        config.security.allowChromeExtensionOrigins
      );

      if (!originValidation.valid) {
        return reply.status(403).send({
          error: 'Forbidden',
          message: originValidation.error,
        });
      }

      // 2. Check rate limit
      const clientIp = getClientIp(request, Boolean(config.security.trustProxy));
      const rateLimitResult = rateLimiter.check(clientIp);
      if (!rateLimitResult.allowed) {
        const retryAfter = Math.max(1, Math.ceil((rateLimitResult.resetTime - Date.now()) / 1000));
        if (typeof reply.header === 'function') {
          reply.header('Retry-After', String(retryAfter));
        }
        return reply.status(429).send({
          error: 'Too Many Requests',
          message: 'Rate limit exceeded. Please try again later.',
          retryAfter,
        });
      }

      // 3. Validate API key is configured
      const apiKeyValidation = validateApiKey(config.xai.apiKey);
      if (!apiKeyValidation.valid) {
        return reply.status(500).send({
          error: 'Internal Server Error',
          message: 'AI service not configured. Please contact the administrator.',
        });
      }

      // 4. Validate request body
      const body = request.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return reply.status(400).send({
          error: 'Bad Request',
          message: 'Request body must be an object',
        });
      }

      // 5. Validate messages (honor configured limits and disallow client system prompts)
      const messagesValidation = validateMessages(body.messages, {
        allowSystemRole: false,
        maxMessageSize: config.request?.maxMessageSize,
        maxContextMessages: config.request?.maxContextMessages,
      });
      if (!messagesValidation.valid) {
        return reply.status(400).send({
          error: 'Bad Request',
          message: messagesValidation.error,
        });
      }

      // 6. Validate optional model override (fall back to configured model if incompatible grok-beta on Groq)
      const requestedModel =
        config.xai.baseUrl.includes('groq.com') && body.model === 'grok-beta'
          ? ''
          : body.model;
      const modelValidation = validateModel(requestedModel, config.xai.model);
      if (!modelValidation.valid) {
        return reply.status(400).send({
          error: 'Bad Request',
          message: modelValidation.error,
        });
      }

      // 7. Validate temperature if provided
      let temperature = 0.7;
      if (body.temperature !== undefined) {
        temperature = parseFloat(body.temperature);
        if (isNaN(temperature) || temperature < 0 || temperature > 2) {
          return reply.status(400).send({
            error: 'Bad Request',
            message: 'Temperature must be between 0 and 2',
          });
        }
      }

      // 8. Validate max_tokens
      const requestedMaxTokens = Number(body.max_tokens);
      const maxTokens = Number.isFinite(requestedMaxTokens) && requestedMaxTokens >= 1
        ? Math.min(Math.floor(requestedMaxTokens), 4096)
        : 1500;

      // 9. Build xAI API request with backend-controlled personality prompt
      const outboundMessages = config.xai.systemPrompt
        ? [{ role: 'system', content: config.xai.systemPrompt }, ...messagesValidation.messages]
        : messagesValidation.messages;

      const xaiRequestBody = {
        model: modelValidation.model,
        messages: outboundMessages,
        temperature,
        stream: false,
        max_tokens: maxTokens,
      };

      // 10. Call xAI API with timeout cleanup and retry on network/transient errors
      const maxRetries = 2;
      let lastError;
      let xaiResponse;

      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), config.request.timeoutMs);

        try {
          xaiResponse = await fetch(`${config.xai.baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${config.xai.apiKey}`,
            },
            body: JSON.stringify(xaiRequestBody),
            signal: controller.signal,
          });

          if (!TRANSIENT_STATUS_CODES.has(xaiResponse.status) || attempt === maxRetries) {
            break;
          }
        } catch (err) {
          lastError = err;
          xaiResponse = null;
          if (attempt === maxRetries) {
            break;
          }
        } finally {
          clearTimeout(timeoutId);
        }

        await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
      }

      if (!xaiResponse) {
        return reply.status(502).send({
          error: 'Bad Gateway',
          message: 'AI service unavailable. Please try again later.',
          details: lastError ? lastError.message : 'Unknown error',
        });
      }

      // 11. Parse xAI response
      let xaiData;
      try {
        xaiData = await xaiResponse.json();
      } catch (err) {
        return reply.status(502).send({
          error: 'Bad Gateway',
          message: 'Invalid response from AI service',
        });
      }

      if (!xaiResponse.ok) {
        const upstreamError =
          typeof xaiData.error === 'string'
            ? xaiData.error
            : xaiData.error?.message || xaiData.message || 'AI service returned an error';
        return reply.status(xaiResponse.status).send({
          error: 'AI Service Error',
          message: upstreamError,
        });
      }

      // 12. Extract assistant message
      const assistantMessage = xaiData.choices?.[0]?.message;
      if (!assistantMessage) {
        return reply.status(502).send({
          error: 'Bad Gateway',
          message: 'No response from AI service',
        });
      }

      // 13. Build response
      const response = {
        id: xaiData.id || `manu-${Date.now()}`,
        model: modelValidation.model,
        created: Date.now(),
        message: {
          role: 'assistant',
          content: assistantMessage.content || '',
        },
        usage: xaiData.usage || null,
        responseTimeMs: Date.now() - startTime,
      };

      return reply.status(200).send(response);
    } catch (err) {
      console.error('[Chat Route Error]', err);
      return reply.status(500).send({
        error: 'Internal Server Error',
        message: 'An unexpected error occurred',
      });
    }
  };
}

module.exports = createChatRoute;