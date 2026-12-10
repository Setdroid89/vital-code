import { $ } from "../core/dom.js";

/** Accesos principales del encabezado. */
export function initHomeFeature(app) {
  $("#settingsBtn")?.addEventListener("click", () => app.showPage("settings"));
  return { ready: true };
}
