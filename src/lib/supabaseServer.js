/* ==========================================================================
   Siree — @supabase/server Express Integration Helper
   Uses core primitives from @supabase/server/core with new API keys:
   SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY, SUPABASE_JWKS_URL
   ========================================================================== */

const env = require('../config/env');
const {
  resolveEnv,
  verifyCredentials,
  createContextClient,
  createAdminClient
} = require('@supabase/server/core');

function extractCredentialsFromExpress(req) {
  const authHeader = String(req.headers.authorization || '');
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const apikeyHeader = req.headers.apikey;
  const apikey = typeof apikeyHeader === 'string' && apikeyHeader.trim() ? apikeyHeader.trim() : null;
  return { token, apikey };
}

function getSupabaseServerStatus() {
  const resolved = resolveEnv();
  const hasUrl = Boolean(env.SUPABASE_URL);
  const hasPublishableKey = Boolean(env.SUPABASE_PUBLISHABLE_KEY);
  const hasSecretKey = Boolean(env.SUPABASE_SECRET_KEY);
  const hasJwksUrl = Boolean(env.SUPABASE_JWKS_URL);

  return {
    env_resolved: !resolved.error,
    url_configured: hasUrl,
    publishable_key_configured: hasPublishableKey,
    secret_key_configured: hasSecretKey,
    jwks_url_configured: hasJwksUrl,
    ready_for_user_auth: hasUrl && (hasJwksUrl || hasPublishableKey),
    ready_for_admin_client: hasUrl && hasSecretKey,
    env_error: resolved.error ? resolved.error.message : null
  };
}

async function verifySupabaseRequest(req, options = { auth: 'user' }) {
  const credentials = extractCredentialsFromExpress(req);
  return verifyCredentials(credentials, options);
}

function getSupabaseClients(authResult = null) {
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
        const { supabase, supabaseAdmin } = getSupabaseClients(auth);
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
  extractCredentialsFromExpress,
  getSupabaseServerStatus,
  verifySupabaseRequest,
  getSupabaseClients,
  requireSupabaseAuth
};
