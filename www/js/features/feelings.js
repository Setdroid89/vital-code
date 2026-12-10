import { $, escapeHTML, prefersReducedMotion } from "../core/dom.js";
import { emotionLabels as EMOTION_LABELS, positiveEmotions as POSITIVE_EMOTIONS, emotionSuggestions } from "../../content/emotions.js";
import { evaluateFeelingRouting } from "./feelings-rules.js";

/** Check-in emocional y diario personal. El historial permanece solo en este dispositivo. */
export function initFeelingsFeature(app) {
  const MOOD_HISTORY_KEY = "vc-private-daily-mood-v1";
  const suggestions = emotionSuggestions;

  function suggestionForEmotion(emotion) {
    return suggestions[emotion] || suggestions.otro;
  }

function showFeelingSuggestion(emotion,intensity){
  const rec=suggestionForEmotion(emotion),tool=rec.tool?app.data.orientationTools.find(item=>item.id===rec.tool):null,target=tool?tool.title:"Pausa para recuperar la calma",result=$("#feelingResult");
  const positiveNote=POSITIVE_EMOTIONS.has(emotion)&&intensity>=4?"Una emoción agradable puede sentirse muy intensa. La intensidad 4 o 5 no se interpreta como crisis cuando la emoción es positiva.":"La sugerencia es una opción de autocuidado, no una obligación ni un diagnóstico.";
  result.hidden=false;result.innerHTML=`<div class="suggestion-result"><div class="eyebrow">UNA SUGERENCIA PARA ESTE MOMENTO</div><h2>${escapeHTML(target)}</h2><p>${escapeHTML(rec.intro)}</p><p class="suggestion-note">${escapeHTML(positiveNote)}</p>${tool?`<button type="button" class="action-btn" data-open-suggested-tool="${escapeHTML(rec.tool)}">Abrir guía paso a paso</button>`:`<button type="button" class="secondary-btn" data-open-breathing>Ver ejercicios de respiración</button>`}<button type="button" class="secondary-btn" data-open-all-tools>Ver todas las herramientas</button></div>${app.metrics.utilityFeedbackMarkup("feelings")}`;
}

/* Diario emocional personal: se guarda solo localmente y nunca se sincroniza. */
function localDateKey(date=new Date()){
  const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,"0"),d=String(date.getDate()).padStart(2,"0");
  return `${y}-${m}-${d}`;
}
function readMoodHistory(){
  try{const value=JSON.parse(localStorage.getItem(MOOD_HISTORY_KEY)||"[]");return Array.isArray(value)?value.filter(x=>x&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&EMOTION_LABELS[x.emotion]&&Number(x.intensity)>=1&&Number(x.intensity)<=5):[];}catch(_){return [];}
}
function saveDailyMood(emotion,intensity){
  const history=readMoodHistory(),date=localDateKey(),entry={date,emotion,intensity:Number(intensity)};
  const index=history.findIndex(item=>item.date===date);
  if(index>=0)history[index]=entry;else history.unshift(entry);
  history.sort((a,b)=>b.date.localeCompare(a.date));
  try{localStorage.setItem(MOOD_HISTORY_KEY,JSON.stringify(history.slice(0,90)));return true;}catch(_){return false;}
}
function renderMoodHistory(){
  const panel=$("#moodHistoryList");if(!panel)return;
  const history=readMoodHistory(),clear=$("#clearMoodHistoryBtn");if(clear)clear.disabled=history.length===0;
  if(!history.length){panel.innerHTML='<div class="empty-history">Aún no has guardado registros. Marca la opción de guardar en el formulario para crear tu historial personal.</div>';return;}
  panel.innerHTML=history.map(item=>`<article class="mood-history-item"><div><strong>${escapeHTML(EMOTION_LABELS[item.emotion])}</strong><small>${escapeHTML(new Date(`${item.date}T12:00:00`).toLocaleDateString("es-CL",{weekday:"long",year:"numeric",month:"long",day:"numeric"}))}</small></div><span class="mood-intensity">Intensidad ${item.intensity}/5</span></article>`).join("");
}

/* Contactos personales de marcación rápida: permanecen solo en este dispositivo. */
const feelingsForm=$("#feelingsForm");
if(feelingsForm){
  feelingsForm.addEventListener("submit",event=>{
    event.preventDefault();
    const emotion=$("#emotionSelect").value,intensity=Number($("#intensitySelect").value);
    const suicidal=Boolean($("#suicideConcern")?.checked),immediateDanger=Boolean($("#immediateRisk")?.checked);
    if(!emotion||!Number.isInteger(intensity)||intensity<1||intensity>5){feelingsForm.reportValidity();return;}
    app.metrics.trackFeatureUse("feelings");
    if($("#saveDailyMood")?.checked){
      const saved=saveDailyMood(emotion,intensity);
      const result=$("#feelingResult");
      if(saved)renderMoodHistory();
      else if(result){result.hidden=false;result.innerHTML='<p role="status">No fue posible guardar el historial en este dispositivo. Puedes seguir utilizando las herramientas.</p>';}
    }
    /* Riesgo explícito siempre deriva; intensidad alta deriva solo con una emoción clasificada como malestar. */
    const routing=evaluateFeelingRouting({emotion,intensity,suicidal,immediateDanger});
    const explicitUrgency=routing.urgent;
    const highDistress=routing.highDistress;
    if(routing.shouldRedirect){
      // El denominador del indicador incluye solo malestar alto (emoción de malestar + intensidad 4–5).
      // Un riesgo urgente con emoción positiva se deriva, pero no se cuenta como "malestar intenso".
      if(highDistress) app.metrics.updateMetric(data=>{data.intenseCheckins+=1;});
      app.showPage("resources",{crisis:true,urgent:explicitUrgency,suicidal,high:highDistress});
      // El numerador aumenta únicamente si la navegación a la pantalla de Ayuda se realizó.
      if(highDistress && $("#resources")?.classList.contains("active")) {
        app.metrics.updateMetric(data=>{data.intenseRedirects+=1;});
      }
      $("#crisisNotice")?.focus({preventScroll:true});
      if(intensity===5&&highDistress&&!explicitUrgency){
        const note=$("#crisisNotice");if(note)note.insertAdjacentHTML("afterbegin",'<p class="call-now-label"><strong>Tu malestar es muy intenso. Considera contactar ahora a una persona de confianza o a Salud Responde (600 360 7777).</strong></p>');
      }
      return;
    }
    showFeelingSuggestion(emotion,intensity);
    $("#feelingResult")?.scrollIntoView({behavior:prefersReducedMotion?"auto":"smooth",block:"nearest"});
  });
}

  const clearMoodButton = $("#clearMoodHistoryBtn");
  clearMoodButton?.addEventListener("click", () => {
    if (!readMoodHistory().length) return;
    if (window.confirm("¿Borrar únicamente tu historial emocional personal de este dispositivo? Las estadísticas agregadas no se modificarán.")) {
      try { localStorage.removeItem(MOOD_HISTORY_KEY); } catch (_) { }
      renderMoodHistory();
    }
  });

  const api = { renderMoodHistory, evaluateFeelingRouting };
  app.feelings = api;
  return api;
}
