import { $, $$, escapeHTML, prefersReducedMotion } from "../core/dom.js";

/** Guías interactivas. Los pasos editables están en content/orientation-tools.js. */
export function initOrientationFeature(app) {
  const orientationTools = app.data.orientationTools;
  const orientationGuideState = Object.create(null);

function getGuideSteps(tool){
  return Array.isArray(tool.guideSteps) && tool.guideSteps.length
    ? tool.guideSteps
    : (tool.steps||[]).map((instruction,index)=>({title:`Paso ${index+1}`,instruction}));
}
function getGuideState(tool){
  if(!orientationGuideState[tool.id]) orientationGuideState[tool.id]={index:0,values:{},completed:false};
  return orientationGuideState[tool.id];
}
function guideFieldMarkup(field,value,index){
  if(!field)return "";
  const label=escapeHTML(field.label||"Tu respuesta (opcional)");
  const placeholder=escapeHTML(field.placeholder||"");
  const rows=Math.max(2,Math.min(8,Number(field.rows)||3));
  return `<div class="guide-field"><label for="guide-answer-${index}">${label}</label><textarea id="guide-answer-${index}" data-guide-input rows="${rows}" maxlength="1200" placeholder="${placeholder}">${escapeHTML(value||"")}</textarea><small>Puedes escribir para organizar tus ideas. También puedes hacer el ejercicio mentalmente y dejarlo vacío.</small></div>`;
}
function renderGuidedToolStep(tool,card){
  const panel=card.querySelector(".orientation-guide");
  if(!panel)return;
  const guideSteps=getGuideSteps(tool);
  const state=getGuideState(tool);
  const index=Math.max(0,Math.min(state.index,guideSteps.length));
  state.index=index;
  if(index>=guideSteps.length){
    state.completed=true;
    panel.innerHTML=`
      <div class="guide-complete" role="status" aria-live="polite">
        <div class="guide-complete-mark" aria-hidden="true">✓</div>
        <div class="eyebrow">GUÍA FINALIZADA</div>
        <h3>Has recorrido todos los pasos</h3>
        <p>No necesitas sentirte diferente de inmediato. Quédate con el paso que te haya resultado más útil y elige qué hacer a continuación, sin exigirte resolver todo ahora.</p>
        <div class="guide-complete-actions"><button class="action-btn" type="button" data-guide-restart>Volver a realizar la guía</button><button class="secondary-btn" type="button" data-guide-close>Volver a orientación</button></div>
        ${app.metrics.utilityFeedbackMarkup("orientation")}
      </div>`;
    panel.querySelector("[data-guide-restart]").onclick=()=>{
      state.index=0;state.values={};state.completed=false;
      renderGuidedToolStep(tool,card);
      panel.scrollIntoView({behavior:prefersReducedMotion?"auto":"smooth",block:"nearest"});
    };
    panel.querySelector("[data-guide-close]").onclick=()=>closeOrientationGuide(card);
    return;
  }
  state.completed=false;
  const step=guideSteps[index]||{};
  const percent=Math.round(((index+1)/guideSteps.length)*100);
  panel.innerHTML=`
    <div class="guide-panel-top">
      <div><div class="eyebrow">GUÍA INTERACTIVA</div><span class="guide-counter">Paso ${index+1} de ${guideSteps.length}</span></div>
      <button class="guide-close" type="button" data-guide-close aria-label="Cerrar guía">Cerrar</button>
    </div>
    <div class="guide-progress-track" role="progressbar" aria-label="Avance de la guía" aria-valuemin="0" aria-valuemax="${guideSteps.length}" aria-valuenow="${index+1}"><div class="guide-progress-fill" style="width:${percent}%"></div></div>
    <section class="guide-step-card" aria-live="polite">
      <div class="guide-step-number">${index+1}</div>
      <h3>${escapeHTML(step.title||`Paso ${index+1}`)}</h3>
      <p>${escapeHTML(step.instruction||step.text||"")}</p>
      ${step.action?`<div class="guide-action-hint"><strong>Haz esto:</strong> ${escapeHTML(step.action)}</div>`:""}
      ${guideFieldMarkup(step.input,state.values[index],index)}
    </section>
    <div class="guide-navigation">
      <button class="secondary-btn" type="button" data-guide-prev ${index===0?"disabled":""}>← Anterior</button>
      <button class="action-btn" type="button" data-guide-next>${index===guideSteps.length-1?"Finalizar guía":"Siguiente paso →"}</button>
    </div>
    <p class="guide-footnote">Avanza cuando hayas realizado el paso. No hay un cronómetro: puedes tomarte el tiempo que necesites.</p>
    <p class="guide-privacy">Tus anotaciones se mantienen temporalmente en esta sesión y no se envían a un servidor.</p>`;
  const field=panel.querySelector("[data-guide-input]");
  if(field)field.addEventListener("input",()=>{state.values[index]=field.value;});
  const prev=panel.querySelector("[data-guide-prev]");
  if(prev)prev.onclick=()=>{
    if(index>0){state.index=index-1;renderGuidedToolStep(tool,card);panel.scrollIntoView({behavior:prefersReducedMotion?"auto":"smooth",block:"nearest"});}
  };
  panel.querySelector("[data-guide-next]").onclick=()=>{
    state.index=index+1;
    renderGuidedToolStep(tool,card);
    panel.scrollIntoView({behavior:prefersReducedMotion?"auto":"smooth",block:"nearest"});
  };
  panel.querySelector("[data-guide-close]").onclick=()=>closeOrientationGuide(card);
}
function closeOrientationGuide(card){
  const button=card.querySelector("[data-tool-toggle]");
  const panel=card.querySelector(".orientation-guide");
  if(panel)panel.hidden=true;
  if(button){
    button.setAttribute("aria-expanded","false");
    const tool=orientationTools.find(item=>item.id===button.dataset.toolToggle);
    const state=tool?getGuideState(tool):null;
    button.textContent=state?.completed?"Ver guía completada":(state?.index>0?"Continuar guía":"Iniciar guía paso a paso");
  }
}
function renderOrientationTools(){
  const container=$("#orientationTools");
  if(!container)return;
  container.innerHTML=orientationTools.map((tool,index)=>`
    <article class="orientation-card" data-orientation-card="${escapeHTML(tool.id)}">
      <div class="orientation-card-top">
        <span class="orientation-icon" aria-hidden="true">${escapeHTML(tool.icon||"✧")}</span>
        <span class="orientation-duration">${escapeHTML(tool.duration||"Breve")}</span>
      </div>
      <div class="orientation-label">${escapeHTML(tool.situation)}</div>
      <h2>${escapeHTML(tool.title)}</h2>
      <p class="orientation-target"><strong>Aborda:</strong> ${escapeHTML(tool.target)}</p>
      <p class="orientation-summary">${escapeHTML(tool.summary)}</p>
      <div class="orientation-meta">${getGuideSteps(tool).length} pasos guiados · A tu propio ritmo</div>
      <button class="action-btn orientation-toggle" type="button" data-tool-toggle="${escapeHTML(tool.id)}" aria-expanded="false" aria-controls="tool-details-${index}">Iniciar guía paso a paso</button>
      <div class="orientation-guide" id="tool-details-${index}" hidden></div>
    </article>`).join("");
  $$('[data-tool-toggle]',container).forEach(button=>{
    button.addEventListener("click",()=>{
      const tool=orientationTools.find(item=>item.id===button.dataset.toolToggle);
      const card=button.closest(".orientation-card");
      const panel=card?.querySelector(".orientation-guide");
      if(!tool||!card||!panel)return;
      const opening=button.getAttribute("aria-expanded")!=="true";
      button.setAttribute("aria-expanded",String(opening));
      if(!opening){closeOrientationGuide(card);return;}
      app.metrics.trackFeatureUse("orientation");
      panel.hidden=false;
      button.textContent="Cerrar guía";
      renderGuidedToolStep(tool,card);
      panel.scrollIntoView({behavior:prefersReducedMotion?"auto":"smooth",block:"nearest"});
    });
  });
}

  const api = { renderOrientationTools };
  app.orientation = api;
  return api;
}
