import { $, escapeHTML } from "../core/dom.js";
import { featureLabels as FEATURE_LABELS } from "../../content/feature-labels.js";

/**
 * Servicio de métricas agregadas. No recibe emociones, diario personal ni teléfonos.
 * Se conserva el esquema v8 para no perder las estadísticas ya existentes.
 */
export function initMetricsFeature(app) {
  const featureLabels = FEATURE_LABELS;
    const METRICS_KEY = "vc-local-metrics-v1";
  const METRICS_CONSENT_KEY = "vc-local-metrics-consent-v1";
  const METRICS_SESSION_KEY = "vc-local-metrics-session-counted-v1";
  const FIRST_CONSENT_KEY = "vc-first-consent-decision-v1";
  let resourceVisitHadContact = false;


function hasMetricsConsent(){
  try{return localStorage.getItem(METRICS_CONSENT_KEY)==="yes"&&localStorage.getItem(FIRST_CONSENT_KEY)==="yes";}catch(_){return false;}
}
function emptyMetrics(){
  const now=new Date().toISOString();
  return {version:1,derivationLogicVersion:2,legacyDerivation:{checkins:0,redirects:0},createdAt:now,lastSeenAt:now,sessionCount:0,resourcesVisits:0,resourceVisitsWithContact:0,contactsSelected:0,intenseCheckins:0,intenseRedirects:0,resourcesUser:false,featureUses:{breathing:0,orientation:0,feelings:0,resources:0},feedback:{breathing:{positive:0,total:0},orientation:{positive:0,total:0},feelings:{positive:0,total:0},resources:{positive:0,total:0}}};
}
function readMetrics(){
  try{
    const raw=localStorage.getItem(METRICS_KEY);
    if(!raw)return hasMetricsConsent()?emptyMetrics():null;
    const data=JSON.parse(raw);
    if(!data||data.version!==1)return hasMetricsConsent()?emptyMetrics():null;
    const fresh=emptyMetrics();
    const upgraded={...fresh,...data,featureUses:{...fresh.featureUses,...(data.featureUses||{})},feedback:{...fresh.feedback,...(data.feedback||{})}};
    if(Number(data.derivationLogicVersion)!==2){
      /* v7 no diferenciaba emoción positiva de malestar; preserva esos contadores como históricos sin mezclarlos con el nuevo indicador. */
      upgraded.legacyDerivation={checkins:Number(data.intenseCheckins)||0,redirects:Number(data.intenseRedirects)||0};
      upgraded.intenseCheckins=0;upgraded.intenseRedirects=0;upgraded.derivationLogicVersion=2;
      try{localStorage.setItem(METRICS_KEY,JSON.stringify(upgraded));}catch(_){ }
    }
    return upgraded;
  }catch(_){return null;}
}
function writeMetrics(data){
  if(!hasMetricsConsent()||!data)return;
  try{
    data.lastSeenAt=new Date().toISOString();
    localStorage.setItem(METRICS_KEY,JSON.stringify(data));
    if(window.VitalFirebase?.saveMetrics)window.VitalFirebase.saveMetrics(data).catch(()=>{});
    /* Supabase en paralelo: el servidor solo guarda contadores de una lista blanca. */
    if(window.VitalSupabase?.saveMetrics)window.VitalSupabase.saveMetrics(data).catch(()=>{});
  }catch(_){/* El funcionamiento básico no depende del almacenamiento ni de la nube. */}
}
function registerMetricsSession(){
  if(!hasMetricsConsent())return;
  const data=readMetrics();if(!data)return;
  try{
    if(sessionStorage.getItem(METRICS_SESSION_KEY)!=="yes"){
      data.sessionCount+=1;
      sessionStorage.setItem(METRICS_SESSION_KEY,"yes");
    }
  }catch(_){data.sessionCount+=1;}
  writeMetrics(data);
}
function applyMetricsConsent(allowed){
  try{
    localStorage.setItem(FIRST_CONSENT_KEY,allowed?"yes":"no");
    localStorage.setItem(METRICS_CONSENT_KEY,allowed?"yes":"no");
    if(allowed){
      if(!localStorage.getItem(METRICS_KEY))localStorage.setItem(METRICS_KEY,JSON.stringify(emptyMetrics()));
      Promise.resolve(window.VitalFirebase?.enable?.()).then(()=>syncMetricsWithCloud()).catch(()=>{});
      registerMetricsSession();
    }else{
      /* Retirar consentimiento detiene la captura; no borra estadísticas históricas. */
      window.VitalFirebase?.disable?.();
    }
  }catch(_){/* Se permite utilizar la aplicación aunque el almacenamiento esté bloqueado. */}
  app.settings?.renderPreferences();
}
function updateMetric(mutator){
  if(!hasMetricsConsent())return;
  const data=readMetrics();if(!data)return;
  mutator(data);writeMetrics(data);
}
function trackFeatureUse(feature){
  if(!featureLabels[feature])return;
  updateMetric(data=>{data.featureUses[feature]=(Number(data.featureUses[feature])||0)+1;});
}
function trackResourceVisit(){updateMetric(data=>{data.resourcesVisits+=1;data.resourcesUser=true;});}
function trackResourceContact(){
  updateMetric(data=>{data.contactsSelected+=1;if(!resourceVisitHadContact){data.resourceVisitsWithContact+=1;resourceVisitHadContact=true;}});
}
function utilityFeedbackMarkup(feature){
  return `<div class="utility-feedback" role="group" aria-label="Valorar ${featureLabels[feature]}"><strong>¿Te resultó útil esta funcionalidad?</strong><div class="feedback-options"><button type="button" data-feedback="${feature}" data-value="positive">Sí</button><button type="button" data-feedback="${feature}" data-value="partial">En parte</button><button type="button" data-feedback="${feature}" data-value="negative">No</button></div><small>Valoración opcional. No escribas datos personales.</small></div>`;
}
function recordUtilityFeedback(feature,value,button){
  if(!featureLabels[feature]||!["positive","partial","negative"].includes(value))return;
  updateMetric(data=>{const stat=data.feedback[feature]||(data.feedback[feature]={positive:0,total:0});stat.total+=1;if(value==="positive")stat.positive+=1;});
  const group=button.closest(".utility-feedback");
  if(group){group.querySelectorAll("button[data-feedback]").forEach(item=>{item.disabled=true;item.setAttribute("aria-pressed",String(item===button));});const note=document.createElement("p");note.className="feedback-thanks";note.textContent=hasMetricsConsent()?"Gracias. Tu valoración quedó registrada como un contador agregado.":"Gracias. Tu valoración no se almacena porque la medición está desactivada.";group.appendChild(note);}
}
function upgradeMetricSnapshot(source={}){
  const upgraded={...source};
  if(Number(source.derivationLogicVersion)!==2){
    upgraded.legacyDerivation={checkins:Number(source.intenseCheckins)||0,redirects:Number(source.intenseRedirects)||0};
    upgraded.intenseCheckins=0;upgraded.intenseRedirects=0;upgraded.derivationLogicVersion=2;
  }
  return upgraded;
}
function mergeMetricSnapshots(remote={},local={}){
  remote=upgradeMetricSnapshot(remote);local=upgradeMetricSnapshot(local);
  const merged={...remote,...local};
  ["sessionCount","resourcesVisits","resourceVisitsWithContact","contactsSelected","intenseCheckins","intenseRedirects"].forEach(k=>merged[k]=Math.max(Number(remote[k])||0,Number(local[k])||0));
  merged.resourcesUser=Boolean(remote.resourcesUser||local.resourcesUser);
  merged.featureUses={};["breathing","orientation","feelings","resources"].forEach(k=>merged.featureUses[k]=Math.max(Number(remote.featureUses?.[k])||0,Number(local.featureUses?.[k])||0));
  merged.feedback={};["breathing","orientation","feelings","resources"].forEach(k=>merged.feedback[k]={positive:Math.max(Number(remote.feedback?.[k]?.positive)||0,Number(local.feedback?.[k]?.positive)||0),total:Math.max(Number(remote.feedback?.[k]?.total)||0,Number(local.feedback?.[k]?.total)||0)});
  merged.version=1;merged.derivationLogicVersion=2;merged.legacyDerivation={checkins:Math.max(Number(remote.legacyDerivation?.checkins)||0,Number(local.legacyDerivation?.checkins)||0),redirects:Math.max(Number(remote.legacyDerivation?.redirects)||0,Number(local.legacyDerivation?.redirects)||0)};merged.createdAt=remote.createdAt&&local.createdAt?(new Date(remote.createdAt)<new Date(local.createdAt)?remote.createdAt:local.createdAt):(remote.createdAt||local.createdAt||new Date().toISOString());merged.lastSeenAt=new Date().toISOString();
  return merged;
}
async function syncMetricsWithCloud(){
  if(!hasMetricsConsent())return;
  if(window.VitalFirebase?.loadMetrics){
    try{
      const local=readMetrics()||emptyMetrics(),remote=await window.VitalFirebase.loadMetrics();
      const merged=remote?mergeMetricSnapshots(remote,local):local;
      localStorage.setItem(METRICS_KEY,JSON.stringify(merged));
      await window.VitalFirebase.saveMetrics(merged);
    }catch(_){/* Se conserva la copia local si la nube no responde. */}
  }
  if(window.VitalSupabase?.saveMetrics){
    /* Supabase une en el servidor tomando el máximo de cada contador. */
    try{await window.VitalSupabase.saveMetrics(readMetrics()||emptyMetrics());}catch(_){/* Se reintenta en el próximo registro. */}
  }
}

/* Consentimiento inicial de una sola vez. La decisión puede modificarse luego en Configuración. */
function initializeFirstConsentDialog(){
  const dialog=$("#firstConsentDialog");if(!dialog)return;
  let decided=null;try{decided=localStorage.getItem(FIRST_CONSENT_KEY);}catch(_){ }
  /* La decisión de v7 no cubría la nueva sincronización opcional con Firebase: solicita consentimiento actualizado una sola vez en v8. */
  if(decided==="yes"||decided==="no")return;
  dialog.hidden=false;
  const accept=$("#acceptMetricsConsent"),decline=$("#declineMetricsConsent");
  if(accept)accept.onclick=()=>{try{localStorage.setItem(FIRST_CONSENT_KEY,"yes");}catch(_){ }dialog.hidden=true;applyMetricsConsent(true);};
  if(decline)decline.onclick=()=>{try{localStorage.setItem(FIRST_CONSENT_KEY,"no");}catch(_){ }dialog.hidden=true;applyMetricsConsent(false);};
}

  function startResourceVisit() {
    resourceVisitHadContact = false;
    trackResourceVisit();
  }

  const api = {
    hasConsent: hasMetricsConsent,
    emptyMetrics,
    readMetrics,
    updateMetric,
    registerMetricsSession,
    applyConsent: applyMetricsConsent,
    trackFeatureUse,
    trackResourceVisit,
    startResourceVisit,
    trackResourceContact,
    utilityFeedbackMarkup,
    recordUtilityFeedback,
    syncWithCloud: syncMetricsWithCloud,
    initializeConsentDialog: initializeFirstConsentDialog
  };
  app.metrics = api;
  return api;
}
