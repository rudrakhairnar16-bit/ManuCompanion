'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const RateLimiter = require('../src/utils/rateLimiter');

test('RateLimiter - allows requests under limit', () => {
  const limiter = new RateLimiter({ windowMs: 60000, maxRequests: 5 });
  for (let i = 0; i < 5; i++) {
    const result = limiter.check('ip-1');
    assert.strictEqual(result.allowed, true);
  }
});

test('RateLimiter - blocks requests over limit', () => {
  const limiter = new RateLimiter({ windowMs: 60000, maxRequests: 2 });
  limiter.check('ip-1');
  limiter.check('ip-1');
  const result = limiter.check('ip-1');
  assert.strictEqual(result.allowed, false);
});

test('RateLimiter - different IPs tracked separately', () => {
  const limiter = new RateLimiter({ windowMs: 60000, maxRequests: 1 });
  limiter.check('ip-1');
  const result = limiter.check('ip-2');
  assert.strictEqual(result.allowed, true);
});

test('RateLimiter - returns remaining count', () => {
  const limiter = new RateLimiter({ windowMs: 60000, maxRequests: 3 });
  limiter.check('ip-1');
  const result = limiter.check('ip-1');
  assert.strictEqual(result.remaining, 1);
});

test('RateLimiter - getUsage without incrementing', () => {
  const limiter = new RateLimiter({ windowMs: 60000, maxRequests: 5 });
  limiter.check('ip-1');
  const usage = limiter.getUsage('ip-1');
  assert.strictEqual(usage.used, 1);
  assert.strictEqual(usage.remaining, 4);
});