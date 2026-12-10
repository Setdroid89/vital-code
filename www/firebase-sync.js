/* Adaptador Firebase de Vital Code.
 * Cada instalación solo accede a su propio documento pilot_metrics/{uid}.
 * Todos los usuarios pueden leer public_metrics/current (solo datos agregados).
 * Este cliente no ofrece inicio de sesión ni operaciones administrativas.
 * No se sincronizan emociones individuales, intensidades, diarios ni contactos personales.
 */
(function () {
  "use strict";

  const FIREBASE_VERSION = "13.4.0";
  const CONSENT_KEY = "vc-local-metrics-consent-v1";
  const FIRST_CONSENT_KEY = "vc-first-consent-decision-v1";
  const COLLECTION = "pilot_metrics";
  const PUBLIC_COLLECTION = "public_metrics";
  const PUBLIC_DOCUMENT = "current";

  let appInstance = null;
  let auth = null;
  let db = null;
  let currentUid = null;
  let publicInitPromise = null;
  let privateInitPromise = null;
  let currentStatus = { state: "not-configured", message: "Firebase no está configurado." };

  function hasConsent() {
    try {
      return localStorage.getItem(CONSENT_KEY) === "yes" && localStorage.getItem(FIRST_CONSENT_KEY) === "yes";
    } catch (_) {
      return false;
    }
  }

  function configIsReady(config) {
    if (!config || typeof config !== "object") return false;
    return ["apiKey", "authDomain", "projectId", "appId"].every(key => {
      const value = String(config[key] || "").trim();
      return value && !value.startsWith("REEMPLAZAR_") && !value.includes("YOUR_");
    });
  }

  function setStatus(state, message) {
    currentStatus = { state, message };
    window.dispatchEvent(new CustomEvent("vc-firebase-status", { detail: currentStatus }));
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const existing = [...document.scripts].find(script => script.src === src);
      if (existing) {
        if (existing.dataset.loaded === "yes") return resolve();
        existing.addEventListener("load", resolve, { once: true });
        existing.addEventListener("error", () => reject(new Error("No fue posible cargar Firebase.")), { once: true });
        return;
      }
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = () => { script.dataset.loaded = "yes"; resolve(); };
      script.onerror = () => reject(new Error("No se pudo cargar Firebase. Comprueba tu conexión a Internet."));
      document.head.appendChild(script);
    });
  }

  async function loadFirebaseCore() {
    const config = window.VITAL_FIREBASE_CONFIG;
    if (!configIsReady(config)) throw new Error("Firebase no está configurado correctamente.");
    await loadScript(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-app-compat.js`);
    await loadScript(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-auth-compat.js`);
    await loadScript(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-firestore-compat.js`);
    if (!window.firebase || !firebase.apps) throw new Error("La biblioteca Firebase no está disponible.");
    appInstance = firebase.apps.length ? firebase.app() : firebase.initializeApp(config);
    auth = appInstance.auth();
    db = appInstance.firestore();
    return true;
  }

  async function ensurePublicInitialized() {
    if (!publicInitPromise) {
      publicInitPromise = loadFirebaseCore().catch(error => {
        publicInitPromise = null;
        throw error;
      });
    }
    return publicInitPromise;
  }

  async function initializePrivate() {
    if (!hasConsent()) {
      setStatus("consent-required", "La sincronización de indicadores personales requiere consentimiento.");
      return false;
    }
    await ensurePublicInitialized();
    await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
    if (auth.currentUser && !auth.currentUser.isAnonymous) await auth.signOut();
    if (!auth.currentUser) await auth.signInAnonymously();
    currentUid = auth.currentUser && auth.currentUser.uid;
    if (!currentUid) throw new Error("Firebase no pudo crear una sesión anónima.");
    setStatus("connected", "Firebase conectado. Los indicadores personales se sincronizan con un identificador seudónimo.");
    return true;
  }

  function ensurePrivateInitialized() {
    if (!hasConsent()) {
      setStatus("consent-required", "La sincronización de indicadores personales requiere consentimiento.");
      return Promise.resolve(false);
    }
    if (!privateInitPromise) {
      privateInitPromise = initializePrivate().catch(error => {
        privateInitPromise = null;
        setStatus("error", `Firebase no disponible: ${error.message || "error de conexión"}. Se conservarán los indicadores locales.`);
        return false;
      });
    }
    return privateInitPromise;
  }

  async function loadMetrics() {
    if (!hasConsent() || !(await ensurePrivateInitialized()) || !currentUid) return null;
    const snapshot = await db.collection(COLLECTION).doc(currentUid).get();
    return snapshot.exists && snapshot.data() ? snapshot.data().metrics || null : null;
  }

  async function saveMetrics(metrics) {
    // Nunca escribir métricas del administrador en un documento de usuario.
    if (!hasConsent() || !metrics || !(await ensurePrivateInitialized()) || !currentUid) return false;
    const ref = db.collection(COLLECTION).doc(currentUid);
    await db.runTransaction(async transaction => {
      const snapshot = await transaction.get(ref);
      const remote = snapshot.exists && snapshot.data() ? snapshot.data().metrics || {} : {};
      const merged = mergeMetricSnapshots(remote, metrics);
      transaction.set(ref, {
        uid: currentUid,
        schemaVersion: 1,
        metrics: merged,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    });
    setStatus("connected", "Firebase conectado. Última sincronización personal completada.");
    return true;
  }

  function numericMax(a, b) {
    return Math.max(Number(a) || 0, Number(b) || 0);
  }

  function upgradeMetricSnapshot(source = {}) {
    const upgraded = { ...source };
    if (Number(source.derivationLogicVersion) !== 2) {
      upgraded.legacyDerivation = {
        checkins: Number(source.intenseCheckins) || 0,
        redirects: Number(source.intenseRedirects) || 0
      };
      upgraded.intenseCheckins = 0;
      upgraded.intenseRedirects = 0;
      upgraded.derivationLogicVersion = 2;
    }
    return upgraded;
  }

  function mergeMetricSnapshots(remote = {}, local = {}) {
    remote = upgradeMetricSnapshot(remote);
    local = upgradeMetricSnapshot(local);
    const merged = { ...remote, ...local };
    const scalarKeys = ["sessionCount", "resourcesVisits", "resourceVisitsWithContact", "contactsSelected", "intenseCheckins", "intenseRedirects"];
    scalarKeys.forEach(key => { merged[key] = numericMax(remote[key], local[key]); });
    merged.resourcesUser = Boolean(remote.resourcesUser || local.resourcesUser);
    merged.createdAt = remote.createdAt && local.createdAt
      ? (new Date(remote.createdAt) < new Date(local.createdAt) ? remote.createdAt : local.createdAt)
      : (remote.createdAt || local.createdAt || new Date().toISOString());
    merged.lastSeenAt = remote.lastSeenAt && local.lastSeenAt
      ? (new Date(remote.lastSeenAt) > new Date(local.lastSeenAt) ? remote.lastSeenAt : local.lastSeenAt)
      : (remote.lastSeenAt || local.lastSeenAt || new Date().toISOString());
    merged.featureUses = {};
    ["breathing", "orientation", "feelings", "resources"].forEach(key => {
      merged.featureUses[key] = numericMax(remote.featureUses && remote.featureUses[key], local.featureUses && local.featureUses[key]);
    });
    merged.feedback = {};
    ["breathing", "orientation", "feelings", "resources"].forEach(key => {
      const r = remote.feedback && remote.feedback[key] || {};
      const l = local.feedback && local.feedback[key] || {};
      merged.feedback[key] = { positive: numericMax(r.positive, l.positive), total: numericMax(r.total, l.total) };
    });
    merged.version = 1;
    merged.derivationLogicVersion = 2;
    merged.legacyDerivation = {
      checkins: numericMax(remote.legacyDerivation && remote.legacyDerivation.checkins, local.legacyDerivation && local.legacyDerivation.checkins),
      redirects: numericMax(remote.legacyDerivation && remote.legacyDerivation.redirects, local.legacyDerivation && local.legacyDerivation.redirects)
    };
    return merged;
  }

  async function getGlobalMetrics() {
    await ensurePublicInitialized();
    const snapshot = await db.collection(PUBLIC_COLLECTION).doc(PUBLIC_DOCUMENT).get();
    return snapshot.exists ? snapshot.data() : null;
  }

  async function enable() {
    privateInitPromise = null;
    return ensurePrivateInitialized();
  }

  function disable() {
    setStatus("paused", "Sincronización personal detenida: el consentimiento para registrar estadísticas está desactivado.");
  }

  window.VitalFirebase = {
    enable,
    disable,
    loadMetrics,
    saveMetrics,
    getGlobalMetrics,
    getStatus: () => currentStatus
  };

  if (hasConsent()) ensurePrivateInitialized();
  else if (configIsReady(window.VITAL_FIREBASE_CONFIG)) setStatus("consent-required", "El registro de estadísticas personales espera el consentimiento. Los indicadores globales agregados pueden consultarse.");
  else setStatus("not-configured", "Firebase no está configurado. Los indicadores personales se mantienen en este dispositivo.");
})();
