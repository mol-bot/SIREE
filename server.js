/* ==========================================================================
   NaviWave B2B Maritime Supply Chain - Backend Server
   ========================================================================== */

const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./src/db/database');
const apiRoutes = require('./src/routes/api');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files immediately without waiting on DB
app.use(express.static(__dirname));

// Ensure DB is initialized before handling API requests
let dbInitialized = false;
let dbUnavailable = false;
app.use('/api', async (req, res, next) => {
  if (dbUnavailable) {
    return res.status(503).json({ success: false, error: 'Database unavailable in local demo mode' });
  }
  if (!dbInitialized) {
    try {
      await db.initDB();
      dbInitialized = true;
    } catch (err) {
      dbUnavailable = true;
      return res.status(503).json({ success: false, error: 'Database unavailable in local demo mode' });
    }
  }
  next();
});

// Register REST API routes
app.use('/api', apiRoutes);

// Fallback route for SPA
app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Export app for Vercel Serverless Functions
module.exports = app;

// Start Server (Only if not running on Vercel)
if (process.env.NODE_ENV !== 'production' && process.env.VERCEL !== '1') {
  async function startServer() {
    try {
      await db.initDB();
      dbInitialized = true;
    } catch (err) {
      dbUnavailable = true;
      console.warn('Database not reachable locally; serving frontend with local demo fallback:', err.message);
    }
    app.listen(PORT, () => {
      console.log(`NaviWave server running at http://localhost:${PORT}`);
    });
  }

  startServer();
}
