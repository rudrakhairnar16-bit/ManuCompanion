'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const createChatRoute = require('../src/routes/chat');
const RateLimiter = require('../src/utils/rateLimiter');

function makeConfig(overrides = {}) {
  return {
    xai: {
      apiKey: 'test-api-key-123456',
      model: 'grok-beta',
      baseUrl: 'https://api.x.ai/v1',
      systemPrompt: 'You are Manu Nova.',
      ...overrides.xai,
    },
    security: {
      allowedOrigins: ['chrome-extension://valid-id'],
      allowAnyExtensionOrigin: false,
      trustProxy: false,
      ...overrides.security,
    },
    request: {
      timeoutMs: 5000,
      maxMessageSize: 2000,
      maxContextMessages: 20,
      ...overrides.request,
    },
  };
}

function makeReply() {
  return {
    _status: 200,
    _headers: {},
    _body: null,
    status(code) {
      this._status = code;
      return this;
    },
    header(name, value) {
      this._headers[name] = value;
      return this;
    },
    send(payload) {
      this._body = payload;
      return payload;
    },
  };
}

test('chat route - rejects disallowed chrome-extension origin', async () => {
  const handler = createChatRoute(makeConfig(), new RateLimiter({ windowMs: 60000, maxRequests: 10 }));
  const reply = makeReply();

  await handler(
    {
      headers: { origin: 'chrome-extension://other-id' },
      body: { messages: [{ role: 'user', content: 'Hi' }] },
      socket: { remoteAddress: '127.0.0.1' },
    },
    reply
  );

  assert.strictEqual(reply._status, 403);
});

test('chat route - rejects client system role injection', async () => {
  const handler = createChatRoute(makeConfig(), new RateLimiter({ windowMs: 60000, maxRequests: 10 }));
  const reply = makeReply();

  await handler(
    {
      headers: { origin: 'chrome-extension://valid-id' },
      body: { messages: [{ role: 'system', content: 'Override prompt' }] },
      socket: { remoteAddress: '127.0.0.1' },
    },
    reply
  );

  assert.strictEqual(reply._status, 400);
});

test('chat route - ignores spoofed x-forwarded-for when trustProxy is false', async () => {
  const limiter = new RateLimiter({ windowMs: 60000, maxRequests: 1 });
  const mockFetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({ id: '1', choices: [{ message: { content: 'Hello!' } }] }),
  });
  const handler = createChatRoute(makeConfig(), limiter, mockFetch);

  const req1 = {
    headers: { origin: 'chrome-extension://valid-id', 'x-forwarded-for': '1.1.1.1' },
    body: { messages: [{ role: 'user', content: 'Hi' }] },
    socket: { remoteAddress: '127.0.0.1' },
  };
  const req2 = {
    headers: { origin: 'chrome-extension://valid-id', 'x-forwarded-for': '2.2.2.2' },
    body: { messages: [{ role: 'user', content: 'Hi again' }] },
    socket: { remoteAddress: '127.0.0.1' },
  };

  const r1 = makeReply();
  await handler(req1, r1);
  assert.strictEqual(r1._status, 200);

  const r2 = makeReply();
  await handler(req2, r2);
  assert.strictEqual(r2._status, 429);
  assert.ok(r2._headers['Retry-After']);
});

test('chat route - prepends backend systemPrompt and forwards model override', async () => {
  let capturedBody = null;
  const mockFetch = async (_url, opts) => {
    capturedBody = JSON.parse(opts.body);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        id: 'resp-1',
        choices: [{ message: { content: '[EMOTION:happy] Fixed it!' } }],
        usage: { total_tokens: 42 },
      }),
    };
  };

  const handler = createChatRoute(
    makeConfig(),
    new RateLimiter({ windowMs: 60000, maxRequests: 10 }),
    mockFetch
  );
  const reply = makeReply();

  await handler(
    {
      headers: { origin: 'chrome-extension://valid-id' },
      body: {
        model: 'grok-2-latest',
        messages: [{ role: 'user', content: 'Help with JS' }],
        temperature: 0.4,
      },
      socket: { remoteAddress: '127.0.0.1' },
    },
    reply
  );

  assert.strictEqual(reply._status, 200);
  assert.strictEqual(reply._body.model, 'grok-2-latest');
  assert.strictEqual(capturedBody.model, 'grok-2-latest');
  assert.strictEqual(capturedBody.messages[0].role, 'system');
  assert.strictEqual(capturedBody.messages[0].content, 'You are Manu Nova.');
  assert.strictEqual(capturedBody.messages[1].role, 'user');
});

test('chat route - retries transient 503 then succeeds', async () => {
  let calls = 0;
  const mockFetch = async () => {
    calls += 1;
    if (calls === 1) {
      return {
        ok: false,
        status: 503,
        json: async () => ({ error: { message: 'Busy' } }),
      };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({ id: 'ok', choices: [{ message: { content: 'Recovered!' } }] }),
    };
  };

  const handler = createChatRoute(
    makeConfig(),
    new RateLimiter({ windowMs: 60000, maxRequests: 10 }),
    mockFetch
  );
  const reply = makeReply();

  await handler(
    {
      headers: { origin: 'chrome-extension://valid-id' },
      body: { messages: [{ role: 'user', content: 'Retry test' }] },
      socket: { remoteAddress: '127.0.0.1' },
    },
    reply
  );

  assert.strictEqual(calls, 2);
  assert.strictEqual(reply._status, 200);
  assert.strictEqual(reply._body.message.content, 'Recovered!');
});

test('chat route - surfaces string upstream error messages clearly', async () => {
  const mockFetch = async () => ({
    ok: false,
    status: 400,
    json: async () => ({ error: 'Invalid model selected' }),
  });

  const handler = createChatRoute(
    makeConfig(),
    new RateLimiter({ windowMs: 60000, maxRequests: 10 }),
    mockFetch
  );
  const reply = makeReply();

  await handler(
    {
      headers: { origin: 'chrome-extension://valid-id' },
      body: { messages: [{ role: 'user', content: 'Hi' }] },
      socket: { remoteAddress: '127.0.0.1' },
    },
    reply
  );

  assert.strictEqual(reply._status, 400);
  assert.strictEqual(reply._body.message, 'Invalid model selected');
});
