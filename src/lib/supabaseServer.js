/* ==========================================================================
   Siree — @supabase/server Express Integration Helper
   Uses lazy dynamic import('@supabase/server/core') so CommonJS runtimes
   (including Vercel Serverless Node 20/22) never throw ERR_REQUIRE_ESM
   from @supabase/server's ESM dependency (jose).
   ========================================================================== */

const env = require('../config/env');

let supabaseServerCorePromise = null;

async function loadSupabaseServerCore() {
  if (!supabaseServerCorePromise) {
    supabaseServerCorePromise = import('@supabase/server/core');
  }
  return supabaseServerCorePromise;
}

function extractCredentialsFromExpress(req) {
  const authHeader = String(req.headers.authorization || '');
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const apikeyHeader = req.headers.apikey;
  const apikey = typeof apikeyHeader === 'string' && apikeyHeader.trim() ? apikeyHeader.trim() : null;
  return { token, apikey };
}

function getSupabaseServerStatus() {
  const hasUrl = Boolean(env.SUPABASE_URL);
  const hasPublishableKey = Boolean(env.SUPABASE_PUBLISHABLE_KEY);
  const hasSecretKey = Boolean(env.SUPABASE_SECRET_KEY);
  const hasJwksUrl = Boolean(env.SUPABASE_JWKS_URL);

  return {
    env_resolved: hasUrl,
    url_configured: hasUrl,
    publishable_key_configured: hasPublishableKey,
    secret_key_configured: hasSecretKey,
    jwks_url_configured: hasJwksUrl,
    ready_for_user_auth: hasUrl && (hasJwksUrl || hasPublishableKey),
    ready_for_admin_client: hasUrl && hasSecretKey,
    env_error: hasUrl ? null : '[@supabase/server] SUPABASE_URL is required but not set.'
  };
}

async function verifySupabaseRequest(req, options = { auth: 'user' }) {
  const { verifyCredentials } = await loadSupabaseServerCore();
  const credentials = extractCredentialsFromExpress(req);
  return verifyCredentials(credentials, options);
}

async function getSupabaseClients(authResult = null) {
  const { createContextClient, createAdminClient } = await loadSupabaseServerCore();
  const supabase = createContextClient(
    authResult && authResult.token
      ? { auth: { token: authResult.token, keyName: authResult.keyName } }
      : undefined
  );

  const supabaseAdmin = env.SUPABASE_SECRET_KEY ? createAdminClient() : null;
  return { supabase, supabaseAdmin };
}

function requireSupabaseAuth(options = { auth: 'user' }) {
  return async (req, res, next) => {
    try {
      const { data: auth, error } = await verifySupabaseRequest(req, options);
      if (error) {
        return res.status(error.status || 401).json({
          success: false,
          code: error.code,
          error: error.message
        });
      }

      req.supabaseAuth = auth;
      try {
        const { supabase, supabaseAdmin } = await getSupabaseClients(auth);
        req.supabase = supabase;
        req.supabaseAdmin = supabaseAdmin;
      } catch (_clientErr) {
        req.supabase = null;
        req.supabaseAdmin = null;
      }

      return next();
    } catch (err) {
      return next(err);
    }
  };
}

module.exports = {
  loadSupabaseServerCore,
  extractCredentialsFromExpress,
  getSupabaseServerStatus,
  verifySupabaseRequest,
  getSupabaseClients,
  requireSupabaseAuth
};
