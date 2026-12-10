import { $, $$, escapeHTML, imageMarkup, prefersReducedMotion } from "../core/dom.js";

/** Funcionalidad de respiración. El estado del temporizador no se comparte con otras pantallas. */
export function initBreathingFeature(app) {
  const series = app.data.exerciseSeries;
  let currentSeries = null, frameId = null, running = false, remaining = 0;
  let elapsedInStep = 0, stepIndex = 0, stepElapsedMs = 0, stepStartedAt = null;
  let lastPhaseIndex = -1, lastProgressSecond = -1;

function renderSeries(){
  $("#seriesList").innerHTML=series.map(s=>`
    <article class="series-card">
      ${imageMarkup(s.cover,s.coverAlt||s.title,"series-image")}
      <div class="series-top"><div><h2>${escapeHTML(s.title)}</h2><p>${escapeHTML(s.desc)}</p></div><span class="duration">${escapeHTML(s.duration)}</span></div>
      <div class="series-meta"><span>▤ ${s.steps.length} ${s.steps.length===1?"ejercicio":"ejercicios"}</span>${s.level?`<span>${escapeHTML(s.level)}</span>`:""}</div>
      <div class="recommendation"><b>Recomendado para:</b><div class="symptom-tags">${(s.recommendedFor||[]).map(v=>`<span>${escapeHTML(v)}</span>`).join("")}</div></div>
      <button class="action-btn" data-series="${escapeHTML(s.id)}">Comenzar serie →</button>
    </article>`).join("");
  $$('[data-series]').forEach(b=>b.onclick=()=>openSeries(b.dataset.series));
}
function openSeries(id){
  const selected=series.find(s=>s.id===id);
  if(!selected || !selected.steps?.length) return;
  pauseTimer();
  app.metrics.trackFeatureUse("breathing");
  currentSeries=selected;stepIndex=0;stepElapsedMs=0;elapsedInStep=0;
  renderExercise();app.showPage("exercise");
}
function format(seconds){
  const value=Math.max(0,Math.ceil(Number(seconds)||0));
  return `${Math.floor(value/60).toString().padStart(2,"0")}:${(value%60).toString().padStart(2,"0")}`;
}
function stepDuration(step){return Math.max(0,Number(step.seconds)||0);}
function scaleTarget(motion, previousScale){
  switch(motion){
    case "inhale": return 1.22;
    case "exhale": return 0.82;
    case "hold": return previousScale;
    case "neutral": return 1;
    default: return previousScale;
  }
}

/* Calcula la fase desde el tiempo real transcurrido, no contando ticks. */
function phaseAtTime(step, elapsed){
  const phases=Array.isArray(step.phases)?step.phases:[];
  const stepSeconds=stepDuration(step);
  if(!phases.length){
    return {phase:["Respira naturalmente",stepSeconds,"Sigue a tu propio ritmo."],left:Math.max(0,stepSeconds-elapsed),duration:stepSeconds,index:0,progress:0,fromScale:1,toScale:1,motion:"hold"};
  }
  const durations=phases.map(p=>Math.max(0.1,Number(p[1])||1));
  const cycle=durations.reduce((a,b)=>a+b,0);
  const repeats=step.repeatPhases===true;
  const cycleIndex=repeats?Math.floor(elapsed/cycle):0;
  const position=repeats?(elapsed-(cycleIndex*cycle)):Math.min(elapsed,Math.max(0,cycle-0.000001));

  const targets=[];
  let previousScale=1;
  for(const phase of phases){
    const motion=String(phase[3]||"hold").toLowerCase();
    previousScale=scaleTarget(motion,previousScale);
    targets.push(previousScale);
  }

  let cursor=0,index=phases.length-1;
  for(let i=0;i<durations.length;i++){
    if(position<cursor+durations[i]){index=i;break;}
    cursor+=durations[i];
  }
  const duration=durations[index];
  const offset=Math.max(0,Math.min(duration,position-cursor));
  const motion=String(phases[index][3]||"hold").toLowerCase();
  const fromScale=index===0?(repeats && cycleIndex>0?targets[targets.length-1]:1):targets[index-1];
  const toScale=targets[index];
  return {
    phase:phases[index],left:Math.max(0,duration-offset),duration,index,
    progress:Math.max(0,Math.min(1,offset/duration)),fromScale,toScale,motion
  };
}
function updateProgress(){
  if(!currentSeries)return;
  const total=currentSeries.steps.reduce((n,s)=>n+stepDuration(s),0);
  const completed=currentSeries.steps.slice(0,stepIndex).reduce((n,s)=>n+stepDuration(s),0)+elapsedInStep;
  const pct=total?Math.min(100,Math.round(completed/total*100)):0;
  const bar=$("#seriesProgress");
  if(bar){bar.style.width=`${pct}%`;bar.parentElement.setAttribute("aria-valuenow",String(pct));}
  const label=$("#progressLabel");if(label)label.textContent=`Progreso de la serie: ${pct}%`;
  const stepBar=$("#stepProgress");
  if(stepBar){const stepPct=stepDuration(currentSeries.steps[stepIndex])?Math.min(100,Math.round(elapsedInStep/stepDuration(currentSeries.steps[stepIndex])*100)):0;stepBar.style.width=`${stepPct}%`;}
}
function updatePhase(elapsed,animateOrb=true){
  const step=currentSeries.steps[stepIndex];
  const state=phaseAtTime(step,elapsed);
  const {phase,left,index,progress,fromScale,toScale,motion}=state;
  if(index!==lastPhaseIndex){
    $("#phase").textContent=phase[0];
    $("#instruction").textContent=phase[2]||"Sigue la indicación a tu propio ritmo.";
    $("#orbPhase").textContent=phase[0];
    lastPhaseIndex=index;
  }
  const orb=$("#orb"),orbCount=$("#orbCount");
  if(orb){
    const breathing=step.orbMode==="breathing";
    orb.dataset.motion=breathing?motion:"still";
    let scale=1;
    if(breathing && animateOrb && !prefersReducedMotion){
      const eased=0.5-(Math.cos(Math.PI*progress)/2);
      scale=fromScale+(toScale-fromScale)*eased;
    }
    orb.style.transform=`scale(${scale.toFixed(4)})`;
    orb.setAttribute("aria-label",breathing?`Orbe respiratorio: ${phase[0]}`:`Indicador de fase: ${phase[0]}`);
  }
  if(orbCount)orbCount.textContent=`${Math.max(0,Math.ceil(left-0.000001))} s`;
}
function renderExercise(){
  const step=currentSeries.steps[stepIndex];
  remaining=stepDuration(step);elapsedInStep=0;stepElapsedMs=0;stepStartedAt=null;
  lastPhaseIndex=-1;lastProgressSecond=-1;
  const phase=(step.phases||[])[0]||["Respira naturalmente",remaining,"Sigue a tu propio ritmo."];
  const visual=step.image?imageMarkup(step.image,step.imageAlt||step.name,"exercise-image"):"";
  const breathing=step.orbMode==="breathing";
  const orbCaption=breathing?"RITMO RESPIRATORIO":"ATENCIÓN A LA FASE";
  const orbHint=breathing
    ?"Crece al inhalar, se reduce al exhalar y permanece estable durante las pausas."
    :"El orbe indica el tiempo de cada fase. Respira naturalmente, sin seguir un ritmo impuesto.";
  $("#exerciseContent").innerHTML=`
    <div class="eyebrow">${escapeHTML(currentSeries.title.toUpperCase())}</div>
    <div class="progress-block"><div class="progress-caption"><span>Ejercicio ${stepIndex+1} de ${currentSeries.steps.length}</span><span id="progressLabel">Progreso de la serie: 0%</span></div><div class="progress-track" role="progressbar" aria-label="Progreso de la serie" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div id="seriesProgress" class="progress-fill"></div></div></div>
    <div class="exercise-panel">
      <div class="eyebrow">GUÍA VISUAL · EJERCICIO ${stepIndex+1}</div><h2>${escapeHTML(step.name)}</h2><p>${escapeHTML(step.description||currentSeries.desc)}</p>
      <div class="exercise-visual">${visual}</div>
      <div class="orb-area"><div class="orb-caption">${orbCaption}</div><div class="breath-orb" id="orb" data-motion="still" role="img" aria-label="Indicador visual de fase"><span id="orbPhase">${escapeHTML(phase[0])}</span><strong id="orbCount">—</strong></div><div class="orb-hint">${orbHint}</div></div>
      <div class="step-progress-track"><div id="stepProgress" class="progress-fill"></div></div>
      <div class="timer" id="timer">${format(remaining)}</div><div class="phase" id="phase">${escapeHTML(phase[0])}</div><p class="instruction" id="instruction">${escapeHTML(phase[2]||"")}</p>
      <div class="timer-controls"><button class="action-btn" id="startBtn">Iniciar ejercicio</button><button class="secondary-btn" id="resetBtn">Reiniciar ejercicio</button></div>
      <div class="step-navigation"><button class="secondary-btn" id="prevBtn" ${stepIndex===0?"disabled":""}>← Anterior</button><button class="secondary-btn" id="nextBtn">${stepIndex===currentSeries.steps.length-1?"Finalizar":"Siguiente →"}</button></div>
      <button class="exit-session" id="exitBtn">Salir de la sesión</button>
      <p class="footnote" style="text-align:center">Respira sin forzar. Si sientes mareo, falta de aire o malestar, detén el ejercicio y vuelve a respirar naturalmente.</p>
    </div>`;
  $("#startBtn").onclick=toggleTimer;
  $("#resetBtn").onclick=()=>{pauseTimer();renderExercise();};
  $("#prevBtn").onclick=()=>goToStep(stepIndex-1);
  $("#nextBtn").onclick=()=>stepIndex===currentSeries.steps.length-1?completeSeries():goToStep(stepIndex+1);
  $("#exitBtn").onclick=exitSession;
  $("#exerciseBack").onclick=exitSession;
  $("#orb").style.transform="scale(1)";
  updatePhase(0,false);updateProgress();
}
function updateFrame(elapsedMs){
  const step=currentSeries.steps[stepIndex];
  const totalMs=stepDuration(step)*1000;
  const safeElapsed=Math.max(0,Math.min(totalMs,elapsedMs));
  elapsedInStep=safeElapsed/1000;
  remaining=Math.ceil(Math.max(0,(totalMs-safeElapsed)/1000));
  const timerLabel=$("#timer");
  const formattedTime=format(remaining);
  if(timerLabel && timerLabel.textContent!==formattedTime)timerLabel.textContent=formattedTime;
  updatePhase(elapsedInStep,true);
  const wholeSecond=Math.floor(elapsedInStep);
  if(wholeSecond!==lastProgressSecond){updateProgress();lastProgressSecond=wholeSecond;}
}
function pauseTimer(){
  if(running && stepStartedAt!==null){
    stepElapsedMs+=performance.now()-stepStartedAt;
  }
  running=false;stepStartedAt=null;
  if(frameId!==null){cancelAnimationFrame(frameId);frameId=null;}
  if(currentSeries){
    const totalMs=stepDuration(currentSeries.steps[stepIndex])*1000;
    stepElapsedMs=Math.min(totalMs,stepElapsedMs);
    updateFrame(stepElapsedMs);
  }
  const btn=$("#startBtn");if(btn)btn.textContent=remaining>0?"Continuar":"Iniciar ejercicio";
}
function goToStep(index){
  if(index<0||index>=currentSeries.steps.length)return;
  pauseTimer();stepIndex=index;renderExercise();
}
function animationLoop(now){
  if(!running || !currentSeries)return;
  const totalMs=stepDuration(currentSeries.steps[stepIndex])*1000;
  const elapsedMs=Math.min(totalMs,stepElapsedMs+(now-stepStartedAt));
  updateFrame(elapsedMs);
  if(elapsedMs>=totalMs){
    stepElapsedMs=totalMs;running=false;stepStartedAt=null;frameId=null;
    if(stepIndex<currentSeries.steps.length-1){stepIndex++;renderExercise();}
    else completeSeries();
    return;
  }
  frameId=requestAnimationFrame(animationLoop);
}
function toggleTimer(){
  if(running){pauseTimer();return;}
  const totalMs=stepDuration(currentSeries.steps[stepIndex])*1000;
  if(stepElapsedMs>=totalMs)return;
  running=true;stepStartedAt=performance.now();
  $("#startBtn").textContent="Pausar";
  frameId=requestAnimationFrame(animationLoop);
}
function completeSeries(){
  pauseTimer();
  $("#exerciseContent").innerHTML=`<div class="exercise-panel completion-panel"><div class="completion-mark">✓</div><div class="eyebrow">PRÁCTICA FINALIZADA</div><h2>Serie completada</h2><p>Terminaste ${escapeHTML(currentSeries.title)}. Tómate unos segundos para observar cómo te encuentras.</p>${app.metrics.utilityFeedbackMarkup("breathing")}<button class="action-btn" id="backToSeries">Volver a las series</button></div>`;
  $("#backToSeries").onclick=()=>app.showPage("breathing");
}
function exitSession(){
  if(window.confirm("¿Quieres salir de esta sesión? El ejercicio actual se interrumpirá.")){pauseTimer();app.showPage("breathing");}
}
function validateExerciseCatalog(){
  for(const s of series){
    for(const step of (s.steps||[])){
      const seconds=stepDuration(step);
      const phaseSeconds=(step.phases||[]).reduce((sum,p)=>sum+Math.max(0,Number(p[1])||0),0);
      if(step.repeatPhases!==true && Math.abs(phaseSeconds-seconds)>0.01){
        console.warn(`[Vital Code] ${s.id}/${step.name}: las fases suman ${phaseSeconds}s y el paso dura ${seconds}s. Define repeatPhases:true o ajusta las duraciones.`);
      }
      if(step.repeatPhases===true && phaseSeconds>0 && Math.abs(seconds-Math.round(seconds/phaseSeconds)*phaseSeconds)>0.01){
        console.warn(`[Vital Code] ${s.id}/${step.name}: la duración no completa un número entero de ciclos; la última fase quedará recortada.`);
      }
      if(step.orbMode==="breathing" && (step.phases||[]).some(p=>!["inhale","exhale","hold","neutral"].includes(p[3]))){
        console.warn(`[Vital Code] ${s.id}/${step.name}: cada fase respiratoria debe declarar su movimiento (inhale, exhale, hold o neutral).`);
      }
    }
  }
}
document.addEventListener("visibilitychange",()=>{
  // No continuar guiando respiraciones mientras la pantalla está oculta.
  if(document.hidden && running)pauseTimer();
});


  const api = {
    renderSeries,
    pauseTimer,
    validateExerciseCatalog,
    isRunning: () => running
  };
  app.breathing = api;
  return api;
}
