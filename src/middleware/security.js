const cors = require('cors');
const env = require('../config/env');

/**
 * ============================================================================
 * SIREE — Security Headers, Strict CORS Allowlist & Sliding-Window Rate Limiter
 * ============================================================================
 */

function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob:",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "frame-ancestors 'self'"
    ].join('; ')
  );
  if (env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

function isOriginAllowed(origin) {
  // Non-browser requests (curl, same-origin server calls, unit tests) have no Origin header
  if (!origin) return true;
  if (env.ALLOWED_ORIGINS.includes(origin)) return true;
  // Izinkan localhost / 127.0.0.1 dengan port dev apa pun hanya saat non-production
  if (env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    return true;
  }
  return false;
}

const corsMiddleware = cors({
  origin(origin, callback) {
    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    const err = new Error(`Origin "${origin}" tidak diizinkan oleh kebijakan CORS Siree.`);
    err.statusCode = 403;
    return callback(err);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  maxAge: 600
});

/**
 * Sliding-window in-memory rate limiter tanpa dependensi eksternal.
 */
function createRateLimiter({ windowMs, maxRequests, message }) {
  const hits = new Map();

  function pruneExpired(now) {
    for (const [entryKey, entryTimestamps] of hits.entries()) {
      const fresh = entryTimestamps.filter((ts) => now - ts < windowMs);
      if (fresh.length === 0) {
        hits.delete(entryKey);
      } else {
        hits.set(entryKey, fresh);
      }
    }
  }

  const cleanupInterval = setInterval(() => pruneExpired(Date.now()), Math.max(windowMs, 60000));
  if (typeof cleanupInterval.unref === 'function') {
    cleanupInterval.unref();
  }

  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 1000) {
      pruneExpired(now);
    }

    const key = `${req.ip || req.socket?.remoteAddress || 'unknown'}:${req.baseUrl}`;
    const timestamps = (hits.get(key) || []).filter((ts) => now - ts < windowMs);

    if (timestamps.length >= maxRequests) {
      res.setHeader('Retry-After', String(Math.ceil(windowMs / 1000)));
      return res.status(429).json({
        success: false,
        error: message || 'Terlalu banyak permintaan. Silakan coba lagi sebentar.'
      });
    }

    timestamps.push(now);
    hits.set(key, timestamps);
    return next();
  };
}

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 menit
  maxRequests: 40,
  message: 'Terlalu banyak percobaan autentikasi. Coba lagi dalam 15 menit.'
});

const orchestratorRateLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 menit
  maxRequests: 30,
  message: 'Batas panggilan Central Orchestrator tercapai. Tunggu 1 menit sebelum menjalankan agen kembali.'
});

module.exports = {
  securityHeaders,
  corsMiddleware,
  createRateLimiter,
  authRateLimiter,
  orchestratorRateLimiter
};
