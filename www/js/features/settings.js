import { $ } from "../core/dom.js";

/** Preferencias visuales, consentimiento y estado de Firebase. */
export function initSettingsFeature(app) {
const toggle=$("#themeToggle");
function setTheme(dark){document.body.classList.toggle("dark",dark);toggle.checked=dark;localStorage.setItem("vc-theme",dark?"dark":"light");}
setTheme(localStorage.getItem("vc-theme")==="dark");
toggle.onchange=()=>setTheme(toggle.checked);
function renderSettingsPreferences(){
  const toggle=$("#settingsMetricsConsent");if(toggle)toggle.checked=app.metrics.hasConsent();
  const status=window.VitalFirebase?.getStatus?.();
  const el=$("#firebaseSettingsStatus");if(el)el.textContent=status?.message||"Firebase: no configurado. Los indicadores se almacenan localmente.";
}
function updateFirebaseStatus(status){
  const message=status?.message||"Firebase no está configurado. Los indicadores se mantienen en este dispositivo.";
  const settings=$("#firebaseSettingsStatus");
  if(settings){settings.textContent=message;settings.dataset.state=status?.state||"not-configured";}
}

  const consentToggle = $("#settingsMetricsConsent");
  if (consentToggle) {
    consentToggle.checked = app.metrics.hasConsent();
    consentToggle.addEventListener("change", () => app.metrics.applyConsent(consentToggle.checked));
  }

  const api = {
    renderPreferences: renderSettingsPreferences,
    updateFirebaseStatus
  };
  app.settings = api;
  return api;
}
