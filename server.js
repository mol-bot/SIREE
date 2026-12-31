/* ==========================================================================
   Siree B2B Maritime Supply Chain — Hardened Backend Server
   Modern Processing Hub PPS Kutaraja Lampulo, Banda Aceh
   ========================================================================== */

const express = require('express');
const path = require('path');
const env = require('./src/config/env');
const { initDB } = require('./src/db/database');
const { securityHeaders, corsMiddleware } = require('./src/middleware/security');
const apiRoutes = require('./src/routes/api');
const orchestratorRoutes = require('./src/routes/orchestrator');

const app = express();
const PORT = env.PORT;
const PUBLIC_DIR = path.join(__dirname, 'public');

// Hardening dasar Express
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(securityHeaders);
app.use(corsMiddleware);
app.use(express.json({ limit: '512kb' }));
app.use(express.urlencoded({ extended: true, limit: '512kb' }));

// Layani file statis HANYA dari direktori public/ terisolasi (blokir akses ke server.js, src/, .env)
app.use(
  express.static(PUBLIC_DIR, {
    dotfiles: 'deny',
    index: 'index.html',
    setHeaders(res, filePath) {
      if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
      } else if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    }
  })
);

// Pastikan DB/Repository siap sebelum menangani request API
app.use('/api', async (req, res, next) => {
  try {
    await initDB();
    next();
  } catch (err) {
    next(err);
  }
});

// Register REST API & Central Multi-Agent Orchestrator routes
app.use('/api/orchestrator', orchestratorRoutes);
app.use('/api', apiRoutes);

// 404 khusus API
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, error: 'Endpoint API Siree tidak ditemukan' });
});

// Blokir eksplisit upaya akses file backend/sensitif melalui SPA fallback
app.get(/^\/(server\.js|package\.json|package-lock\.json|vercel\.json|src\/|supabase\/|tests\/|\.env)/i, (req, res) => {
  res.status(404).json({ success: false, error: 'Resource tidak ditemukan' });
});

// Fallback SPA ke public/index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

// Centralized Error Handler (tanpa membocorkan stack trace di production)
app.use((err, req, res, _next) => {
  const statusCode = err.statusCode || 500;
  console.error(`[Siree API Error] ${req.method} ${req.originalUrl}:`, err.message);
  res.status(statusCode).json({
    success: false,
    error:
      statusCode >= 500 && env.NODE_ENV === 'production'
        ? 'Terjadi kesalahan internal pada server Siree.'
        : err.message
  });
});

module.exports = app;

if (require.main === module && process.env.VERCEL !== '1') {
  initDB().then(({ mode }) => {
    app.listen(PORT, () => {
      console.log(`Siree B2B Server berjalan di http://localhost:${PORT} (DB mode: ${mode})`);
    });
  });
}
