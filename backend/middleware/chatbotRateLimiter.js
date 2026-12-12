/**
 * Lightweight in-memory sliding-window rate limiter for chatbot endpoints.
 * Requires no external packages and cleans up expired entries periodically.
 */
function createChatbotRateLimiter({
  windowMs = 60 * 1000,
  maxRequests = 25,
} = {}) {
  const buckets = new Map();

  // Periodic cleanup to keep memory bounded
  const cleanupTimer = setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [key, timestamps] of buckets.entries()) {
      const active = timestamps.filter((ts) => ts > cutoff);
      if (active.length === 0) {
        buckets.delete(key);
      } else {
        buckets.set(key, active);
      }
    }
  }, windowMs);

  if (typeof cleanupTimer.unref === "function") {
    cleanupTimer.unref();
  }

  return function chatbotRateLimiter(req, res, next) {
    const clientIp =
      req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
      req.ip ||
      req.socket?.remoteAddress ||
      "unknown";

    const key = req.user?.id ? `user:${req.user.id}` : `ip:${clientIp}`;
    const now = Date.now();
    const cutoff = now - windowMs;

    const recent = (buckets.get(key) || []).filter((ts) => ts > cutoff);

    if (recent.length >= maxRequests) {
      const oldest = recent[0];
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldest + windowMs - now) / 1000)
      );

      res.setHeader("Retry-After", String(retryAfterSeconds));
      return res.status(429).json({
        error: `Too many chatbot messages. Please wait ${retryAfterSeconds}s before trying again.`,
        code: "RATE_LIMIT_EXCEEDED",
        retryAfterSeconds,
      });
    }

    recent.push(now);
    buckets.set(key, recent);
    next();
  };
}

module.exports = { createChatbotRateLimiter };
