const express = require('express');
const router = express.Router();
const { repo } = require('../db/database');
const { runOrchestrator, processHitlDecision } = require('../agents/orchestrator');
const { orchestratorRunSchema, hitlDecisionSchema } = require('../schemas/validators');
const {
  authenticateJwt,
  resolveScopedMitraId,
  isRoleAllowedForAgentHitl
} = require('../middleware/auth');
const { orchestratorRateLimiter } = require('../middleware/security');

// Seluruh route Central Orchestrator wajib autentikasi JWT
router.use(authenticateJwt);

/**
 * POST /api/orchestrator/run
 * Memicu Agen 1 (STOCK_CHECK), Agen 2 (ORDER_DELIVERED), atau Agen 3 (COLD_CHAIN_CHECK).
 * Dilindungi oleh JWT, RBAC per event_type, isolasi mitra_id, Zod, dan rate limiter.
 */
router.post('/run', orchestratorRateLimiter, async (req, res, next) => {
  try {
    const parsed = orchestratorRunSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: 'Validasi payload orchestrator gagal',
        details: parsed.error.flatten().fieldErrors
      });
    }

    const { event_type, mitra_id } = parsed.data;
    const role = req.user.role;

    // RBAC per trigger event
    if (event_type === 'STOCK_CHECK' && !['chef_sppg', 'admin'].includes(role)) {
      return res.status(403).json({
        success: false,
        error: 'Hanya peran chef_sppg atau admin yang dapat menjalankan Agen 1 (STOCK_CHECK).'
      });
    }
    if (event_type === 'ORDER_DELIVERED' && !['cfo', 'admin', 'logistics'].includes(role)) {
      return res.status(403).json({
        success: false,
        error: 'Hanya peran cfo, logistics, atau admin yang dapat menjalankan Agen 2 (ORDER_DELIVERED).'
      });
    }
    if (event_type === 'COLD_CHAIN_CHECK' && !['logistics', 'admin'].includes(role)) {
      return res.status(403).json({
        success: false,
        error: 'Hanya peran logistics atau admin yang dapat menjalankan Agen 3 (COLD_CHAIN_CHECK).'
      });
    }
    if (event_type === 'USER_CHAT_QUERY' && !parsed.data.chat_message) {
      return res.status(400).json({
        success: false,
        error: 'Field chat_message wajib diisi untuk USER_CHAT_QUERY.'
      });
    }

    // Isolasi mitra_id untuk chef_sppg
    let scopedMitraId = mitra_id;
    if (event_type === 'STOCK_CHECK') {
      const scope = resolveScopedMitraId(req, mitra_id);
      if (scope.error) {
        return res.status(scope.errorStatus).json({ success: false, error: scope.error });
      }
      scopedMitraId = scope.mitraId || mitra_id;
    }

    const run = await runOrchestrator({
      ...parsed.data,
      mitra_id: scopedMitraId,
      user: req.user
    });

    return res.status(201).json({
      success: true,
      message: run.from_cache
        ? `${run.agent_label} memuat hasil antrean HITL aktif dari database.`
        : `${run.agent_label} selesai diproses.`,
      run
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/orchestrator/runs
 * Daftar antrean HITL & riwayat eksekusi Central Orchestrator sesuai scope peran/mitra.
 */
router.get('/runs', async (req, res, next) => {
  try {
    const { agent, hitl_status, mitra_id } = req.query;
    const scope = resolveScopedMitraId(req, mitra_id || null);
    if (scope.error) {
      return res.status(scope.errorStatus).json({ success: false, error: scope.error });
    }

    const runs = await repo.listAgentRuns({
      agentName: agent || null,
      hitlStatus: hitl_status || null,
      mitraId: scope.mitraId
    });

    return res.json({
      success: true,
      count: runs.length,
      runs
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/orchestrator/hitl/:runId
 * Eksekusi gerbang HITL nyata dengan pemeriksaan peran ketat per agen + anti-IDOR.
 */
router.post('/hitl/:runId', async (req, res, next) => {
  try {
    const parsed = hitlDecisionSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: 'Validasi keputusan HITL gagal',
        details: parsed.error.flatten().fieldErrors
      });
    }

    const existingRun = await repo.getAgentRunById(req.params.runId);
    if (!existingRun) {
      return res.status(404).json({ success: false, error: `Agent run ${req.params.runId} tidak ditemukan.` });
    }

    if (!isRoleAllowedForAgentHitl(req.user.role, existingRun.agent_name)) {
      return res.status(403).json({
        success: false,
        error: `Peran "${req.user.role}" tidak berwenang memverifikasi HITL untuk agen "${existingRun.agent_name}".`
      });
    }

    // Anti-IDOR untuk Chef/SPPG pada Agen 1
    if (
      req.user.role === 'chef_sppg' &&
      existingRun.mitra_id &&
      existingRun.mitra_id !== req.user.mitra_id
    ) {
      return res.status(403).json({
        success: false,
        error: 'Akses HITL lintas mitra ditolak.'
      });
    }

    const result = await processHitlDecision(req.params.runId, {
      ...parsed.data,
      reviewer_name: req.user.full_name,
      reviewer_role: req.user.role
    });

    return res.json({
      success: true,
      message: `Keputusan HITL (${parsed.data.action}) berhasil dicatat oleh ${req.user.full_name}.`,
      ...result
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
