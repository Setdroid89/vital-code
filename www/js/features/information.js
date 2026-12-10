import { $, prefersReducedMotion } from "../core/dom.js";
import { breathingInformation, orientationInformation } from "../../content/information.js";

/** Acordeones de información. Modifica el contenido en content/information.js. */
export function initInformationFeature(app) {
function bindInfoAccordion(buttonSelector,detailsSelector,content,openLabel,closedLabel){
  const button=$(buttonSelector),box=$(detailsSelector);
  if(!button||!box)return;
  button.onclick=()=>{
    const opening=box.hidden;
    box.hidden=!opening;
    button.setAttribute("aria-expanded",String(opening));
    button.querySelector("b").textContent=opening?openLabel:closedLabel;
    if(opening){box.innerHTML=content;box.scrollIntoView({behavior:prefersReducedMotion?"auto":"smooth",block:"start"});}
  };
}
bindInfoAccordion("#whyBreathingBtn","#infoDetails",breathingInformation,"Ocultar explicación","¿Por qué funcionan estas técnicas?");
bindInfoAccordion("#whyOrientationBtn","#orientationInfoDetails",orientationInformation,"Ocultar fundamento y fuentes","¿Por qué se seleccionaron estas herramientas?");

  return { ready: true };
}
