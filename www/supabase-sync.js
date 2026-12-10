/* Adaptador Supabase de Vital Code (funciona en paralelo con Firebase).
 * - Cada instalación usa una sesión anónima de Supabase Auth.
 * - Solo se llaman tres funciones del servidor:
 *     save_my_metrics      → guarda los contadores de ESTA instalación (requiere consentimiento).
 *     get_my_metrics       → lee los contadores de ESTA instalación.
 *     get_global_indicators → totales y porcentajes agregados (público, sin sesión ni consentimiento).
 * - La tabla de métricas está en un esquema privado: la app nunca la consulta directamente.
 * - No se envían emociones, intensidades, diarios, notas ni contactos personales.
 * Sin dependencias externas: usa fetch contra la API REST de Supabase.
 */
(function () {
  "use strict";

  const CONSENT_KEY = "vc-local-metrics-consent-v1";
  const FIRST_CONSENT_KEY = "vc-first-consent-decision-v1";
  const SESSION_KEY = "vc-supabase-session-v1";
  const REQUEST_TIMEOUT_MS = 12000;

  const config = window.VITAL_SUPABASE_CONFIG || {};
  const baseUrl = String(config.url || "").replace(/\/+$/, "");
  const apiKey = String(config.publishableKey || "");

  let sessionPromise = null;
  let saving = null;
  let pendingMetrics = null;

  function isConfigured() {
    return /^https:\/\//.test(baseUrl) && apiKey.length > 20 && !/secret|service_role/i.test(apiKey);
  }

  function hasConsent() {
    try {
      return localStorage.getItem(CONSENT_KEY) === "yes" && localStorage.getItem(FIRST_CONSENT_KEY) === "yes";
    } catch (_) {
      return false;
    }
  }

  async function request(path, { method = "POST", body, token } = {}) {
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS) : null;
    try {
      const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
          apikey: apiKey,
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller ? controller.signal : undefined
      });
      const text = await response.text();
      const data = text ? JSON.parse(text) : null;
      if (!response.ok) {
        const error = new Error((data && (data.message || data.msg || data.error_description)) || `Error ${response.status}`);
        error.status = response.status;
        throw error;
      }
      return data;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function readSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch (_) { return null; }
  }

  function storeSession(data) {
    const session = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Number(data.expires_at) || Math.floor(Date.now() / 1000) + (Number(data.expires_in) || 3600)
    };
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch (_) { }
    return session;
  }

  async function obtainSession() {
    const current = readSession();
    const now = Math.floor(Date.now() / 1000);
    if (current && current.access_token && current.expires_at - 60 > now) return current;
    if (current && current.refresh_token) {
      try {
        return storeSession(await request("/auth/v1/token?grant_type=refresh_token", { body: { refresh_token: current.refresh_token } }));
      } catch (error) {
        // Sin conexión: no crear otra instalación; se reintentará más tarde.
        if (!error.status || error.status >= 500) throw error;
      }
    }
    // Primera vez (o sesión anterior inválida): crear una sesión anónima.
    return storeSession(await request("/auth/v1/signup", { body: {} }));
  }

  function ensureSession() {
    if (!sessionPromise) {
      sessionPromise = obtainSession().finally(() => { sessionPromise = null; });
    }
    return sessionPromise;
  }

  async function sendMetrics(metrics) {
    const session = await ensureSession();
    return request("/rest/v1/rpc/save_my_metrics", { body: { p_metrics: metrics }, token: session.access_token });
  }

  /** Guarda los contadores de esta instalación. Las llamadas seguidas se agrupan. */
  async function saveMetrics(metrics) {
    if (!isConfigured() || !hasConsent() || !metrics) return false;
    pendingMetrics = metrics;
    if (saving) return saving;
    saving = (async () => {
      let stored = null;
      try {
        while (pendingMetrics) {
          const next = pendingMetrics;
          pendingMetrics = null;
          stored = await sendMetrics(next);
        }
        return stored;
      } finally {
        saving = null;
      }
    })();
    return saving;
  }

  async function loadMetrics() {
    if (!isConfigured() || !hasConsent()) return null;
    const session = await ensureSession();
    return request("/rest/v1/rpc/get_my_metrics", { body: {}, token: session.access_token });
  }

  /** Indicadores globales agregados, calculados en el momento por el servidor. */
  async function getGlobalMetrics() {
    if (!isConfigured()) throw new Error("Supabase no está configurado.");
    return request("/rest/v1/rpc/get_global_indicators", { body: {} });
  }

  window.VitalSupabase = {
    isConfigured,
    saveMetrics,
    loadMetrics,
    getGlobalMetrics
  };
})();
