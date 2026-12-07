'use strict';

/**
 * Chat route for the Manu backend.
 * Proxies chat requests to xAI Grok API with security validation,
 * rate limiting, retry logic, and error handling.
 */

const { validateMessages, validateOrigin, validateApiKey } = require('../utils/validator');
const RateLimiter = require('../utils/rateLimiter');

/**
 * Create the chat route handler.
 * @param {Object} config - Backend configuration
 * @param {RateLimiter} rateLimiter - Rate limiter instance
 * @param {Object} fetch - Fetch function (injected for testing)
 */
function createChatRoute(config, rateLimiter, fetch = global.fetch) {
  return async (request, reply) => {
    const startTime = Date.now();

    try {
      // 1. Validate origin
      const origin = request.headers.origin || request.headers.referer || '';
      const originValidation = validateOrigin(
        origin,
        config.security.allowedOrigins,
        config.security.allowAnyExtensionOrigin
      );

      if (!originValidation.valid) {
        return reply.status(403).send({
          error: 'Forbidden',
          message: originValidation.error,
        });
      }

      // 2. Get client IP for rate limiting
      const clientIp = request.headers['x-forwarded-for'] ||
        request.socket.remoteAddress ||
        'unknown';

      // 3. Check rate limit
      const rateLimitResult = rateLimiter.check(clientIp);
      if (!rateLimitResult.allowed) {
        return reply.status(429).send({
          error: 'Too Many Requests',
          message: 'Rate limit exceeded. Please try again later.',
          retryAfter: Math.ceil(rateLimitResult.resetTime / 1000 - Date.now() / 1000),
        });
      }

      // 4. Validate API key is configured
      const apiKeyValidation = validateApiKey(config.xai.apiKey);
      if (!apiKeyValidation.valid) {
        return reply.status(500).send({
          error: 'Internal Server Error',
          message: 'AI service not configured. Please contact the administrator.',
        });
      }

      // 5. Parse and validate request body
      let body;
      try {
        body = request.body;
      } catch (err) {
        return reply.status(400).send({
          error: 'Bad Request',
          message: 'Invalid JSON body',
        });
      }

      if (!body || typeof body !== 'object') {
        return reply.status(400).send({
          error: 'Bad Request',
          message: 'Request body must be an object',
        });
      }

      // 6. Validate messages
      const messagesValidation = validateMessages(body.messages);
      if (!messagesValidation.valid) {
        return reply.status(400).send({
          error: 'Bad Request',
          message: messagesValidation.error,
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

      // 8. Build xAI API request
      const xaiRequestBody = {
        model: config.xai.model,
        messages: messagesValidation.messages,
        temperature,
        stream: false,
        max_tokens: body.max_tokens || 1000,
      };

      // 9. Call xAI API with timeout and retry
      const maxRetries = 2;
      let lastError;
      let xaiResponse;

      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), config.request.timeoutMs);

          xaiResponse = await fetch(`${config.xai.baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${config.xai.apiKey}`,
            },
            body: JSON.stringify(xaiRequestBody),
            signal: controller.signal,
          });

          clearTimeout(timeoutId);
          break;
        } catch (err) {
          lastError = err;
          if (attempt < maxRetries) {
            // Exponential backoff
            await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
          }
        }
      }

      if (!xaiResponse) {
        return reply.status(502).send({
          error: 'Bad Gateway',
          message: 'AI service unavailable. Please try again later.',
          details: lastError ? lastError.message : 'Unknown error',
        });
      }

      // 10. Parse xAI response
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
        return reply.status(xaiResponse.status).send({
          error: 'AI Service Error',
          message: xaiData.error?.message || 'AI service returned an error',
        });
      }

      // 11. Extract assistant message
      const assistantMessage = xaiData.choices?.[0]?.message;
      if (!assistantMessage) {
        return reply.status(502).send({
          error: 'Bad Gateway',
          message: 'No response from AI service',
        });
      }

      // 12. Build response
      const response = {
        id: xaiData.id || `manu-${Date.now()}`,
        model: config.xai.model,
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