import { loadSections } from "./core/section-loader.js";
import { $, $$, escapeHTML, imageMarkup, prefersReducedMotion } from "./core/dom.js";
import { exerciseSeries } from "../content/exercises.js";
import { orientationTools } from "../content/orientation-tools.js";
import { initHomeFeature } from "./features/home.js";
import { initNavigationFeature } from "./features/navigation.js";
import { initBreathingFeature } from "./features/breathing.js";
import { initOrientationFeature } from "./features/orientation.js";
import { initInformationFeature } from "./features/information.js";
import { initMetricsFeature } from "./features/metrics.js";
import { initFeelingsFeature } from "./features/feelings.js";
import { initHelpFeature } from "./features/help.js";
import { initContactsFeature } from "./features/contacts.js";
import { initSettingsFeature } from "./features/settings.js";
import { initGlobalIndicatorsFeature } from "./features/global-indicators.js";
import { bindGlobalEvents } from "./features/events.js";

async function startApplication() {
  const app = {
    data: { exerciseSeries, orientationTools },
    dom: { $, $$, escapeHTML, imageMarkup, prefersReducedMotion }
  };

  // 1) Cargar HTML de pantallas y diálogos antes de buscar elementos en el DOM.
  await loadSections();

  // 2) Inicializar servicios antes de las funcionalidades que los utilizan.
  initMetricsFeature(app);
  initSettingsFeature(app);
  initGlobalIndicatorsFeature(app);
  initContactsFeature(app);
  initHelpFeature(app);
  initFeelingsFeature(app);
  initBreathingFeature(app);
  initOrientationFeature(app);
  initInformationFeature(app);
  initNavigationFeature(app);
  initHomeFeature(app);
  bindGlobalEvents(app);

  // 3) Estado inicial y render de contenido.
  app.breathing.validateExerciseCatalog();
  app.breathing.renderSeries();
  app.orientation.renderOrientationTools();
  app.feelings.renderMoodHistory();
  app.contacts.renderSavedContacts();
  app.settings.updateFirebaseStatus(window.VitalFirebase?.getStatus?.());

  app.metrics.initializeConsentDialog();
  if (app.metrics.hasConsent()) {
    app.metrics.registerMetricsSession();
    app.metrics.syncWithCloud();
  } else {
    window.VitalFirebase?.disable?.();
  }

  window.addEventListener("vc-firebase-status", event => {
    app.settings.updateFirebaseStatus(event.detail);
  });

  // Limpieza de una clave antigua que ya no se utiliza.
  try { localStorage.removeItem("vc-completed-sessions"); } catch (_) { }

  const isLocalDevelopment = ["localhost", "127.0.0.1", "[::1]", "::1"].includes(location.hostname);
  if ("serviceWorker" in navigator && !isLocalDevelopment && !window.Capacitor) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
  }

  console.info("Vital Code 2.0: módulos cargados correctamente.");
}

startApplication().catch(error => {
  console.error("No se pudo iniciar Vital Code:", error);
  const main = document.querySelector("#appMain");
  if (main) main.innerHTML = '<section class="screen active"><h1>No se pudo cargar Vital Code</h1><p>Comprueba que estás ejecutando la aplicación desde un servidor local o desde Capacitor y que los archivos del proyecto están completos.</p></section>';
});
