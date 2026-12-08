'use strict';

const http = require('http');
const config = require('./config');
const createHealthRoute = require('./routes/health');
const createChatRoute = require('./routes/chat');
const RateLimiter = require('./utils/rateLimiter');
const { isValidBrowserExtensionOrigin } = require('./utils/validator');

/**
 * Simple HTTP router for the Manu backend.
 * Supports GET and POST methods with path matching.
 */
class Router {
  constructor() {
    this.routes = new Map(); // method + path -> handler
  }

  get(path, handler) {
    this.routes.set(`GET:${path}`, handler);
    return this;
  }

  post(path, handler) {
    this.routes.set(`POST:${path}`, handler);
    return this;
  }

  /**
   * Match a request to a route handler.
   * Returns { handler, params } or null.
   */
  match(method, pathname) {
    const key = `${method}:${pathname}`;
    if (this.routes.has(key)) {
      return { handler: this.routes.get(key), params: {} };
    }

    // Try dynamic route matching (e.g., /api/:param)
    for (const [routeKey, handler] of this.routes.entries()) {
      const [routeMethod, routePath] = routeKey.split(':');
      if (routeMethod !== method) continue;

      const routeParts = routePath.split('/');
      const requestParts = pathname.split('/');

      if (routeParts.length !== requestParts.length) continue;

      const params = {};
      let matched = true;
      for (let i = 0; i < routeParts.length; i++) {
        if (routeParts[i].startsWith(':')) {
          params[routeParts[i].slice(1)] = requestParts[i];
        } else if (routeParts[i] !== requestParts[i]) {
          matched = false;
          break;
        }
      }

      if (matched) {
        return { handler, params };
      }
    }

    return null;
  }
}

/**
 * Parse JSON body from request stream with a strict 1 MB byte limit.
 * @param {http.IncomingMessage} req
 * @returns {Promise<any>}
 */
function parseBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    const maxBytes = 1024 * 1024;
    let settled = false;

    req.on('data', (chunk) => {
      if (settled) return;
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        settled = true;
        req.destroy();
        reject(new Error('Request body too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (settled) return;
      settled = true;
      if (totalBytes === 0) {
        resolve(null);
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch (err) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', (err) => {
      if (!settled) {
        settled = true;
        reject(err);
      }
    });
  });
}

/**
 * Determine the allowed CORS origin header for a request.
 * @param {http.IncomingMessage} req
 * @param {Object} activeConfig
 * @returns {string|null}
 */
function resolveCorsOrigin(req, activeConfig) {
  const origin = req.headers.origin;
  if (!origin) return null;
  if (activeConfig.security.allowAnyExtensionOrigin) {
    return origin;
  }
  if (
    activeConfig.security.allowChromeExtensionOrigins &&
    isValidBrowserExtensionOrigin(origin)
  ) {
    return origin;
  }
  if (activeConfig.security.allowedOrigins.includes(origin)) {
    return origin;
  }
  return null;
}

/**
 * Send JSON response.
 * @param {http.ServerResponse} res
 * @param {number} statusCode
 * @param {Object} data
 * @param {string|null} corsOrigin
 * @param {Record<string, string>} extraHeaders
 */
function sendJson(res, statusCode, data, corsOrigin = null, extraHeaders = {}) {
  const body = JSON.stringify(data);
  const headers = {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body),
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  };
  if (corsOrigin) {
    headers['Access-Control-Allow-Origin'] = corsOrigin;
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
    headers['Vary'] = 'Origin';
  }
  res.writeHead(statusCode, headers);
  res.end(body);
}

/**
 * Create a Node/Vercel-compatible HTTP request handler.
 * @param {Object} [customConfig]
 * @param {Function} [customFetch]
 */
function createRequestHandler(customConfig = config, customFetch = global.fetch) {
  const router = new Router();
  const rateLimiter = new RateLimiter(customConfig.rateLimit);

  // Create route handlers
  const healthHandler = createHealthRoute(customConfig);
  const chatHandler = createChatRoute(customConfig, rateLimiter, customFetch);

  // Register routes
  router.get('/health', healthHandler);
  router.post('/chat', chatHandler);

  return async (req, res) => {
    try {
      const corsOrigin = resolveCorsOrigin(req, customConfig);

      // Handle CORS preflight
      if (req.method === 'OPTIONS') {
        const headers = { 'Content-Length': 0 };
        if (corsOrigin) {
          headers['Access-Control-Allow-Origin'] = corsOrigin;
          headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
          headers['Access-Control-Allow-Headers'] = 'Content-Type';
          headers['Vary'] = 'Origin';
        }
        res.writeHead(corsOrigin ? 204 : 403, headers);
        res.end();
        return;
      }

      // Parse URL safely with WHATWG URL API
      const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
      const pathname = parsedUrl.pathname;
      const query = Object.fromEntries(parsedUrl.searchParams.entries());

      // Match route
      const match = router.match(req.method, pathname);

      if (!match) {
        sendJson(res, 404, {
          error: 'Not Found',
          message: `Route ${req.method} ${pathname} not found`,
        }, corsOrigin);
        return;
      }

      // Parse body for POST requests (support pre-parsed req.body in serverless runtimes)
      let body = null;
      if (req.method === 'POST') {
        if (req.body !== undefined) {
          body = req.body;
        } else {
          try {
            body = await parseBody(req);
          } catch (err) {
            sendJson(res, 400, {
              error: 'Bad Request',
              message: err.message || 'Invalid request body',
            }, corsOrigin);
            return;
          }
        }
      }

      // Build request object for handler
      const handlerRequest = {
        method: req.method,
        url: req.url,
        pathname,
        query,
        headers: req.headers,
        body,
        socket: req.socket,
      };

      // Build reply object
      const handlerReply = {
        _statusCode: 200,
        _headers: {},
        status(code) {
          this._statusCode = code;
          return this;
        },
        header(name, value) {
          this._headers[name] = value;
          return this;
        },
        send(data) {
          sendJson(res, this._statusCode || 200, data, corsOrigin, this._headers);
        },
      };

      // Execute handler
      const result = await match.handler(handlerRequest, handlerReply);

      // If handler didn't already send a response
      if (!res.writableEnded && result) {
        sendJson(res, handlerReply._statusCode || 200, result, corsOrigin, handlerReply._headers);
      }
    } catch (err) {
      console.error('[Server Error]', err);
      if (!res.writableEnded) {
        sendJson(res, 500, {
          error: 'Internal Server Error',
          message: 'An unexpected error occurred',
        });
      }
    }
  };
}

/**
 * Create and configure the HTTP server.
 * @param {Object} [customConfig]
 * @param {Function} [customFetch]
 */
function createServer(customConfig = config, customFetch = global.fetch) {
  return http.createServer(createRequestHandler(customConfig, customFetch));
}

/**
 * Start the server.
 */
function start() {
  const server = createServer();

  server.listen(config.server.port, config.server.host, () => {
    console.log(`
╔═════════════════════════════════════════════════╗
║         Manu Companion Backend                  ║
╠═════════════════════════════════════════════════╣
║  Server: http://${config.server.host}:${config.server.port} ║
║  Health: http://${config.server.host}:${config.server.port}/health ║
║  Chat:   http://${config.server.host}:${config.server.port}/chat   ║
║  Model:  ${config.xai.model.padEnd(20)}║
║  API Key: ${config.xai.apiKey ? 'Configured' : 'NOT CONFIGURED'.padEnd(22)}║
╚══════════════════════════════════════════════════╝
    `);

    if (!config.xai.apiKey || config.xai.apiKey.length < 10) {
      console.warn('WARNING: xAI API key not configured. Copy .env.example to .env and set XAI_API_KEY.');
    }

    if (config.security.allowedOrigins.length === 0) {
      console.warn('WARNING: No allowed origins configured. Set ALLOWED_ORIGINS in .env.');
    }
  });

  // Graceful shutdown
  process.on('SIGTERM', () => {
    console.log('SIGTERM received. Shutting down gracefully...');
    server.close(() => {
      console.log('Server closed.');
      process.exit(0);
    });
  });

  process.on('SIGINT', () => {
    console.log('SIGINT received. Shutting down gracefully...');
    server.close(() => {
      console.log('Server closed.');
      process.exit(0);
    });
  });

  return server;
}

module.exports = { createRequestHandler, createServer, start, Router };

// Only start if run directly
if (require.main === module) {
  start();
}