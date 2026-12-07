'use strict';

/**
 * Simple in-memory rate limiter.
 * Tracks requests per IP address within a sliding window.
 */
class RateLimiter {
  constructor({ windowMs, maxRequests }) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
    this.requests = new Map(); // ip -> [{ timestamp }]
  }

  /**
   * Check if a request from the given IP is allowed.
   * Returns { allowed: boolean, remaining: number, resetTime: number }
   */
  check(ip) {
    const now = Date.now();
    const windowStart = now - this.windowMs;

    // Get or create request history for this IP
    if (!this.requests.has(ip)) {
      this.requests.set(ip, []);
    }
    const history = this.requests.get(ip);

    // Remove outdated entries
    const validRequests = history.filter((t) => t > windowStart);

    // Check if under limit
    const allowed = validRequests.length < this.maxRequests;

    if (allowed) {
      validRequests.push(now);
    }

    this.requests.set(ip, validRequests);

    // Clean up old IPs periodically
    if (this.requests.size > 1000) {
      for (const [key, times] of this.requests.entries()) {
        if (times.length === 0 || times[times.length - 1] < windowStart) {
          this.requests.delete(key);
        }
      }
    }

    return {
      allowed,
      remaining: Math.max(0, this.maxRequests - validRequests.length),
      resetTime: now + this.windowMs,
    };
  }

  /**
   * Get current usage for an IP (without incrementing)
   */
  getUsage(ip) {
    const now = Date.now();
    const windowStart = now - this.windowMs;
    const history = this.requests.get(ip) || [];
    const validRequests = history.filter((t) => t > windowStart);
    return {
      used: validRequests.length,
      remaining: Math.max(0, this.maxRequests - validRequests.length),
      limit: this.maxRequests,
    };
  }
}

module.exports = RateLimiter;