import { $, escapeHTML } from "../core/dom.js";

/**
 * Indicadores globales del piloto (pantalla Ajustes).
 * Lee únicamente el resumen agregado que calcula Supabase en el momento
 * (función get_global_indicators) mediante window.VitalSupabase.getGlobalMetrics().
 * No accede a datos individuales.
 * Los datos se cargan al abrir Ajustes (no al iniciar la app) y con el botón "Actualizar".
 */
export function initGlobalIndicatorsFeature(app) {
  const LOAD_TIMEOUT_MS = 15000;
  const SMALL_SAMPLE = 10;
  const UTILITY_LABELS = [
    ["breathing", "Respiración"],
    ["orientation", "Orientación"],
    ["feelings", "Identificación emocional"],
    ["resources", "Recursos de ayuda"]
  ];

  let loaded = false;
  let loading = null;

  const els = () => ({
    body: $("#globalIndicatorsBody"),
    status: $("#globalIndicatorsStatus"),
    meta: $("#globalIndicatorsMeta"),
    button: $("#globalIndicatorsRefresh")
  });

  function setState(state, message) {
    const { status, body, meta, button } = els();
    if (status) {
      status.dataset.state = state;
      status.textContent = message || "";
      status.hidden = !message;
    }
    if (state !== "ready") {
      if (body) body.innerHTML = "";
      if (meta) meta.innerHTML = "";
    }
    if (button) {
      button.disabled = state === "loading";
      button.textContent = state === "loading" ? "Cargando…" : "Actualizar";
    }
  }

  function formatPercentage(indicator) {
    const value = indicator?.percentage;
    if (value === null || value === undefined || !Number.isFinite(Number(value))) return null;
    const rounded = Math.round(Number(value) * 10) / 10;
    return `${String(rounded).replace(".", ",")}%`;
  }

  function fraction(indicator) {
    const numerator = Number(indicator?.numerator) || 0;
    const denominator = Number(indicator?.denominator) || 0;
    return `${numerator} / ${denominator}`;
  }

  function indicatorRow(label, indicator, { note = "", extra = "" } = {}) {
    const percentage = formatPercentage(indicator);
    const width = percentage ? Math.max(0, Math.min(100, Number(indicator.percentage))) : 0;
    return `<li class="global-indicator${percentage ? "" : " no-data"}">
      <div class="global-indicator-head">
        <span class="global-indicator-label">${escapeHTML(label)}${note ? ` <small>${escapeHTML(note)}</small>` : ""}</span>
        <span class="global-indicator-value">${percentage ? escapeHTML(percentage) : "Sin datos"}</span>
      </div>
      <div class="progress-track" aria-hidden="true"><div class="progress-fill" style="width:${width}%"></div></div>
      <div class="global-indicator-foot"><span>${escapeHTML(fraction(indicator))}</span>${extra}</div>
    </li>`;
  }

  function targetBadge(indicator) {
    if (!indicator) return "";
    const target = Number(indicator.targetPercentage ?? 100);
    if (formatPercentage(indicator) === null) return `<span class="global-target">Meta ${target}%</span>`;
    return indicator.targetMet
      ? `<span class="global-target met">Meta ${target}% · cumplida</span>`
      : `<span class="global-target unmet">Meta ${target}% · no cumplida</span>`;
  }

  function toDate(value) {
    if (!value) return null;
    if (typeof value.toDate === "function") return value.toDate();
    if (typeof value.seconds === "number") return new Date(value.seconds * 1000);
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function formatDate(date) {
    const pad = n => String(n).padStart(2, "0");
    return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function render(data) {
    const { body, meta } = els();
    const indicators = data?.indicators || {};
    const utility = indicators.perceivedUtilityByFeature || {};
    if (body) {
      body.innerHTML = `<ul class="global-indicator-list">
        ${indicatorRow("Derivaciones ante malestar intenso", indicators.intenseDistressReferrals, { extra: targetBadge(indicators.intenseDistressReferrals) })}
        ${indicatorRow("Acceso a recursos de ayuda", indicators.helpResourceAccess)}
        ${indicatorRow("Contactos utilizados", indicators.contactsUsed)}
        ${indicatorRow("Usuarios recurrentes", indicators.returningUsers, { note: "por instalación" })}
      </ul>
      <h3 class="global-indicator-subtitle">Utilidad percibida</h3>
      <ul class="global-indicator-list compact">
        ${UTILITY_LABELS.map(([key, label]) => indicatorRow(label, utility[key])).join("")}
      </ul>`;
    }
    if (meta) {
      const installations = Number(data?.installationsCount) || 0;
      const updated = toDate(data?.updatedAt);
      const label = installations === 1 ? "instalación" : "instalaciones";
      meta.innerHTML = `<p class="global-indicators-meta">Basado en ${installations} ${label}${updated ? ` · actualizado el ${escapeHTML(formatDate(updated))}` : ""}</p>${installations < SMALL_SAMPLE ? '<p class="global-indicators-warning">Muestra pequeña: los porcentajes aún no son representativos</p>' : ""}`;
    }
  }

  function withTimeout(promise) {
    return Promise.race([
      promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), LOAD_TIMEOUT_MS))
    ]);
  }

  async function load({ force = false } = {}) {
    if (loading) return loading;
    if (loaded && !force) return;
    if (!navigator.onLine) {
      setState("offline", "Sin conexión. Conéctate a Internet y pulsa «Actualizar».");
      return;
    }
    if (typeof window.VitalSupabase?.getGlobalMetrics !== "function") {
      setState("error", "No se pudieron cargar los indicadores.");
      return;
    }
    setState("loading", "Cargando indicadores…");
    loading = (async () => {
      try {
        const data = await withTimeout(window.VitalSupabase.getGlobalMetrics());
        if (!data || !(Number(data.installationsCount) > 0)) {
          setState("empty", "Aún no hay indicadores calculados.");
          loaded = true;
          return;
        }
        render(data);
        setState("ready", "");
        loaded = true;
      } catch (error) {
        console.warn("Indicadores globales no disponibles:", error);
        loaded = false;
        if (!navigator.onLine) setState("offline", "Sin conexión. Conéctate a Internet y pulsa «Actualizar».");
        else setState("error", "No se pudieron cargar los indicadores.");
      } finally {
        loading = null;
      }
    })();
    return loading;
  }

  els().button?.addEventListener("click", () => load({ force: true }));

  const api = { load, refresh: () => load({ force: true }) };
  app.globalIndicators = api;
  return api;
}
