const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

const rootDir = path.resolve(__dirname, '../..');
const envLocalPath = path.join(rootDir, '.env.local');
const envPath = path.join(rootDir, '.env');

if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
}
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

const DEFAULT_DEV_JWT_SECRET = 'siree-local-dev-secret-change-in-production-2026';
const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret = process.env.JWT_SECRET || DEFAULT_DEV_JWT_SECRET;

if (nodeEnv === 'production' && (!process.env.JWT_SECRET || jwtSecret === DEFAULT_DEV_JWT_SECRET || jwtSecret.length < 32)) {
  throw new Error('[Siree Security] JWT_SECRET produksi wajib diisi minimal 32 karakter acak.');
}

function sanitizeWaNumber(raw) {
  const digits = String(raw || '6282260362389').replace(/\D/g, '');
  return digits.length >= 10 ? digits : '6282260362389';
}

const env = {
  PORT: parseInt(process.env.PORT || '3000', 10),
  NODE_ENV: nodeEnv,
  DATABASE_URL: process.env.DATABASE_URL || '',
  SUPABASE_URL: process.env.SUPABASE_URL || '',
  SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY || '',
  SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY || '',
  SUPABASE_JWKS_URL: process.env.SUPABASE_JWKS_URL || '',
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || '',
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  JWT_SECRET: jwtSecret,
  ALLOWED_ORIGINS: (
    process.env.ALLOWED_ORIGINS ||
    'http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  LLM_PROVIDER: (process.env.LLM_PROVIDER || 'gemini').toLowerCase(),
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || '',
  OPENAI_MODEL: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  LLM_TIMEOUT_MS: parseInt(process.env.LLM_TIMEOUT_MS || '12000', 10),
  AGENT_CACHE_TTL_MS: parseInt(process.env.AGENT_CACHE_TTL_MS || '300000', 10),
  NEXT_PUBLIC_ADMIN_WA_NUMBER: sanitizeWaNumber(
    process.env.NEXT_PUBLIC_ADMIN_WA_NUMBER || process.env.ADMIN_WA_NUMBER || '6282260362389'
  ),
  NEXT_PUBLIC_CONTACT_EMAIL: String(
    process.env.NEXT_PUBLIC_CONTACT_EMAIL || process.env.CONTACT_EMAIL || 'rezaaryandi.id@gmail.com'
  ).trim()
};

module.exports = env;
