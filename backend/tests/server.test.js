'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const { createServer, createRequestHandler } = require('../src/server');

function makeTestConfig() {
  return {
    xai: {
      apiKey: 'test-api-key-123456',
      model: 'grok-beta',
      baseUrl: 'https://api.x.ai/v1',
      systemPrompt: 'You are Manu Nova.',
    },
    server: {
      port: 0,
      host: '127.0.0.1',
    },
    security: {
      allowedOrigins: ['chrome-extension://allowed-ext'],
      allowAnyExtensionOrigin: false,
      trustProxy: false,
    },
    rateLimit: {
      windowMs: 60000,
      maxRequests: 10,
    },
    request: {
      timeoutMs: 5000,
      maxMessageSize: 2000,
      maxContextMessages: 20,
    },
  };
}

async function withServer(customFetch, fn) {
  const server = createServer(makeTestConfig(), customFetch);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('HTTP server - /health returns ok without leaking wildcard CORS to unallowed origins', async () => {
  await withServer(global.fetch, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/health`, {
      headers: { Origin: 'https://untrusted.example' },
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.headers.get('access-control-allow-origin'), null);
    const data = await res.json();
    assert.strictEqual(data.status, 'ok');
    assert.strictEqual(data.xai.configured, true);
  });
});

test('HTTP server - OPTIONS preflight allows configured extension origin and rejects unknown origin', async () => {
  await withServer(global.fetch, async (baseUrl) => {
    const allowedRes = await fetch(`${baseUrl}/chat`, {
      method: 'OPTIONS',
      headers: { Origin: 'chrome-extension://allowed-ext' },
    });
    assert.strictEqual(allowedRes.status, 204);
    assert.strictEqual(
      allowedRes.headers.get('access-control-allow-origin'),
      'chrome-extension://allowed-ext'
    );

    const deniedRes = await fetch(`${baseUrl}/chat`, {
      method: 'OPTIONS',
      headers: { Origin: 'https://evil.example' },
    });
    assert.strictEqual(deniedRes.status, 403);
    assert.strictEqual(deniedRes.headers.get('access-control-allow-origin'), null);
  });
});

test('Serverless request handler - supports pre-parsed req.body and api/index.js export', async () => {
  const apiHandler = require('../api/index');
  assert.strictEqual(typeof apiHandler, 'function');

  const mockFetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      id: 'serverless-1',
      choices: [{ message: { content: 'From Vercel handler' } }],
    }),
  });

  const handler = createRequestHandler(makeTestConfig(), mockFetch);
  let statusCode = 0;
  let rawBody = '';
  const mockReq = {
    method: 'POST',
    url: '/chat',
    headers: {
      host: 'manu-backend.vercel.app',
      origin: 'chrome-extension://allowed-ext',
    },
    body: {
      messages: [{ role: 'user', content: 'Hi serverless' }],
    },
    socket: { remoteAddress: '127.0.0.1' },
  };
  const mockRes = {
    writableEnded: false,
    writeHead(code) {
      statusCode = code;
    },
    end(data) {
      rawBody = data;
      this.writableEnded = true;
    },
  };

  await handler(mockReq, mockRes);
  assert.strictEqual(statusCode, 200);
  const parsed = JSON.parse(rawBody);
  assert.strictEqual(parsed.message.content, 'From Vercel handler');
});

test('HTTP server - POST /chat handles full roundtrip with mocked upstream', async () => {
  const mockFetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      id: 'chat-1',
      choices: [{ message: { content: 'Hello from Manu Nova!' } }],
    }),
  });

  await withServer(mockFetch, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'chrome-extension://allowed-ext',
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'Hey Manu' }],
      }),
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.message.content, 'Hello from Manu Nova!');
  });
});
