const env = require('../config/env');

/**
 * ============================================================================
 * SIREE — Server-Side LLM Client (@google/genai + Rate-Limit 429 Protection)
 * ============================================================================
 * - Menggunakan SDK resmi @google/genai pada sisi server (GEMINI_API_KEY hanya
 *   dibaca dari .env.local, tidak pernah bocor ke klien).
 * - Jika terkena limit HTTP 429 / timeout / API key kosong, otomatis kembali ke
 *   fallback deterministik tanpa menyebabkan crash UI.
 */

let geminiClientInstance = null;

function getGeminiClient() {
  if (!env.GEMINI_API_KEY) return null;
  if (!geminiClientInstance) {
    const { GoogleGenAI } = require('@google/genai');
    geminiClientInstance = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  }
  return geminiClientInstance;
}

function hasConfiguredLlmKey() {
  if (env.LLM_PROVIDER === 'deterministic') return false;
  if (env.LLM_PROVIDER === 'openai') return Boolean(env.OPENAI_API_KEY);
  return Boolean(env.GEMINI_API_KEY);
}

function withTimeout(promise, timeoutMs = env.LLM_TIMEOUT_MS) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(`LLM timeout setelah ${timeoutMs}ms`);
      err.code = 'LLM_TIMEOUT';
      reject(err);
    }, timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

async function callGeminiSdkJson({ systemPrompt, userPrompt }) {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi');
  }

  const response = await withTimeout(
    ai.models.generateContent({
      model: env.GEMINI_MODEL,
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.2,
        responseMimeType: 'application/json'
      }
    }),
    env.LLM_TIMEOUT_MS
  );

  const rawText = typeof response?.text === 'string' ? response.text : '';
  if (!rawText.trim()) {
    throw new Error('Respons JSON Gemini kosong');
  }
  return JSON.parse(rawText);
}

async function callOpenAiJson({ systemPrompt, userPrompt }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.LLM_TIMEOUT_MS);
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: env.OPENAI_MODEL,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    });

    if (res.status === 429) {
      const err = new Error('HTTP 429 Rate Limit OpenAI');
      err.status = 429;
      throw err;
    }
    if (!res.ok) {
      throw new Error(`OpenAI API HTTP ${res.status}`);
    }

    const data = await res.json();
    const rawText = data?.choices?.[0]?.message?.content;
    if (!rawText) {
      throw new Error('Respons OpenAI kosong');
    }
    return JSON.parse(rawText);
  } finally {
    clearTimeout(timer);
  }
}

async function generateStructuredReasoning({ systemPrompt, userPrompt, fallbackBuilder }) {
  if (!hasConfiguredLlmKey()) {
    return {
      mode: 'deterministic_fallback',
      provider: 'local_guardrail_engine',
      rate_limited: false,
      data: fallbackBuilder(),
      warning: null
    };
  }

  try {
    const data =
      env.LLM_PROVIDER === 'openai'
        ? await callOpenAiJson({ systemPrompt, userPrompt })
        : await callGeminiSdkJson({ systemPrompt, userPrompt });

    return {
      mode: 'llm_verified',
      provider: env.LLM_PROVIDER === 'openai' ? 'openai' : 'gemini_sdk',
      rate_limited: false,
      data,
      warning: null
    };
  } catch (err) {
    const isRateLimit = err?.status === 429 || String(err?.message || '').includes('429');
    return {
      mode: 'deterministic_fallback',
      provider: 'local_guardrail_engine',
      rate_limited: isRateLimit,
      data: fallbackBuilder(),
      warning: isRateLimit
        ? 'Batas kuota Gemini API sementara tercapai (HTTP 429). Menampilkan hasil cadangan deterministik yang ramah.'
        : `LLM upstream fallback aktif: ${err.message}`
    };
  }
}

module.exports = {
  hasConfiguredLlmKey,
  generateStructuredReasoning
};
