// Lightweight in-memory rate limiter middleware (zero external dependencies)

const requestCounts = new Map();

// Periodic cleanup of stale rate-limit records every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of requestCounts.entries()) {
    if (now - record.startTime > record.windowMs) {
      requestCounts.delete(key);
    }
  }
}, 5 * 60 * 1000).unref();

function rateLimiter({ windowMs = 60 * 1000, max = 60, message = 'Too many requests, please try again later.' } = {}) {
  return (req, res, next) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
    const key = `${req.path}_${ip}`;
    const now = Date.now();

    const record = requestCounts.get(key);

    if (!record || now - record.startTime > windowMs) {
      requestCounts.set(key, {
        count: 1,
        startTime: now,
        windowMs
      });
      return next();
    }

    record.count++;

    if (record.count > max) {
      res.setHeader('Retry-After', Math.ceil((record.startTime + windowMs - now) / 1000));
      return res.status(429).json({
        success: false,
        error: message
      });
    }

    next();
  };
}

module.exports = rateLimiter;
