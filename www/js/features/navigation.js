import { $, $$ } from "../core/dom.js";

/** Navegación central: las pantallas no deben cambiar clases .active por su cuenta. */
export function initNavigationFeature(app) {
function showPage(id, options={}){
  if(id !== "exercise" && app.breathing.isRunning()) app.breathing.pauseTimer();
  const alreadyOnResources=$("#resources")?.classList.contains("active");
  $$(".screen").forEach(x=>x.classList.toggle("active",x.id===id));
  if(id==="resources"){
    if(!alreadyOnResources){app.metrics.startResourceVisit();app.metrics.trackFeatureUse("resources");}
    app.help.renderCrisisNotice(options);
  }
  if(id==="settings"){app.settings.renderPreferences();app.globalIndicators?.load();}
  if(id==="feelings")app.feelings.renderMoodHistory();
  if(id==="quick-calls")app.contacts.renderSavedContacts();
  window.scrollTo(0,0);
}
$$("[data-page]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));


  const api = { showPage };
  app.showPage = showPage;
  return api;
}
