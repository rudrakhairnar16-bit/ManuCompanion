'use strict';

const http = require('http');
const url = require('url');
const config = require('./config');
const createHealthRoute = require('./routes/health');
const createChatRoute = require('./routes/chat');
const RateLimiter = require('./utils/rateLimiter');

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
 * Parse JSON body from request stream.
 * @param {http.IncomingMessage} req
 * @returns {Promise<any>}
 */
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
      // Prevent overly large bodies
      if (body.length > 1024 * 1024) {
        req.destroy();
        reject(new Error('Request body too large'));
      }
    });
    req.on('end', () => {
      if (!body) {
        resolve(null);
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch (err) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

/**
 * Send JSON response.
 * @param {http.ServerResponse} res
 * @param {number} statusCode
 * @param {Object} data
 */
function sendJson(res, statusCode, data) {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body),
    'Access-Control-Allow-Origin': '*', // Extension communicates via message passing
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Origin',
  });
  res.end(body);
}

/**
 * Create and configure the HTTP server.
 */
function createServer() {
  const router = new Router();
  const rateLimiter = new RateLimiter(config.rateLimit);

  // Create route handlers
  const healthHandler = createHealthRoute(config);
  const chatHandler = createChatRoute(config, rateLimiter);

  // Register routes
  router.get('/health', healthHandler);
  router.post('/chat', chatHandler);

  return http.createServer(async (req, res) => {
    const startTime = Date.now();

    try {
      // Handle CORS preflight
      if (req.method === 'OPTIONS') {
        res.writeHead(204, {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Origin',
          'Content-Length': 0,
        });
        res.end();
        return;
      }

      // Parse URL
      const parsedUrl = url.parse(req.url, true);
      const pathname = parsedUrl.pathname;

      // Match route
      const match = router.match(req.method, pathname);

      if (!match) {
        sendJson(res, 404, {
          error: 'Not Found',
          message: `Route ${req.method} ${pathname} not found`,
        });
        return;
      }

      // Parse body for POST requests
      let body = null;
      if (req.method === 'POST') {
        try {
          body = await parseBody(req);
        } catch (err) {
          sendJson(res, 400, {
            error: 'Bad Request',
            message: err.message || 'Invalid request body',
          });
          return;
        }
      }

      // Build request object for handler
      const handlerRequest = {
        method: req.method,
        url: req.url,
        pathname,
        query: parsedUrl.query,
        headers: req.headers,
        body,
        socket: req.socket,
      };

      // Build reply object
      const handlerReply = {
        status(code) {
          this._statusCode = code;
          return this;
        },
        send(data) {
          sendJson(res, this._statusCode || 200, data);
        },
        _statusCode: 200,
      };

      // Execute handler
      const result = await match.handler(handlerRequest, handlerReply);

      // If handler didn't already send a response
      if (!res.writableEnded && result) {
        sendJson(res, handlerReply._statusCode || 200, result);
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
  });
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

module.exports = { createServer, start };

// Only start if run directly
if (require.main === module) {
  start();
}