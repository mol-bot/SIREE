const jwt = require('jsonwebtoken');
const env = require('../config/env');

/**
 * ============================================================================
 * SIREE — Authentication, RBAC & Tenant Isolation Middleware (Anti-IDOR)
 * ============================================================================
 */

function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

/**
 * Wajib autentikasi JWT untuk seluruh endpoint bisnis & orchestrator.
 */
function authenticateJwt(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Akses ditolak. Token autentikasi Bearer diperlukan.'
    });
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    req.user = {
      id: decoded.sub,
      email: decoded.email,
      full_name: decoded.full_name,
      role: decoded.role,
      mitra_id: decoded.mitra_id || null
    };
    return next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      error: 'Token autentikasi tidak valid atau telah kedaluwarsa.'
    });
  }
}

/**
 * Pembatasan peran ketat (RBAC).
 */
function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Autentikasi diperlukan.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `Akses ditolak. Peran "${req.user.role}" tidak memiliki izin untuk operasi ini.`
      });
    }
    return next();
  };
}

/**
 * Anti-IDOR / Isolasi Mitra:
 * - Untuk role chef_sppg: selalu paksa mitra_id dari JWT (req.user.mitra_id).
 *   Jika request mencoba mengakses mitra_id berbeda, tolak dengan HTTP 403.
 * - Untuk role internal (admin, cfo, logistics): boleh memakai mitra_id yang diminta.
 */
function resolveScopedMitraId(req, requestedMitraId = null) {
  if (!req.user) return { errorStatus: 401, error: 'Autentikasi diperlukan.' };

  if (req.user.role === 'chef_sppg') {
    if (requestedMitraId && requestedMitraId !== req.user.mitra_id) {
      return {
        errorStatus: 403,
        error: 'Akses lintas mitra ditolak (RLS/RBAC Guard: Anda hanya dapat mengakses data mitra Anda sendiri).'
      };
    }
    return { mitraId: req.user.mitra_id };
  }

  return { mitraId: requestedMitraId || null };
}

/**
 * Memastikan keputusan HITL hanya dapat dilakukan oleh peran yang berwenang atas agen tersebut.
 */
function isRoleAllowedForAgentHitl(role, agentName) {
  if (role === 'admin') return true;
  if (agentName === 'demand_auto_replenishment' && role === 'chef_sppg') return true;
  if (agentName === 'billing_efaktur_audit' && role === 'cfo') return true;
  if (agentName === 'cold_chain_morning_route' && role === 'logistics') return true;
  return false;
}

module.exports = {
  authenticateJwt,
  requireRoles,
  resolveScopedMitraId,
  isRoleAllowedForAgentHitl
};
