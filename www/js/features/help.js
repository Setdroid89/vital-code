import { $ } from "../core/dom.js";

/** Mensajes de derivación y crisis. La pantalla completa se edita en sections/help.html. */
export function initHelpFeature(app) {
function renderCrisisNotice(options={}){
  const notice=$("#crisisNotice");if(!notice)return;
  if(!options.crisis){notice.hidden=true;notice.innerHTML="";return;}
  notice.hidden=false;
  if(options.urgent){
    const suicidal=Boolean(options.suicidal);
    notice.innerHTML=`<strong>Busca ayuda humana ahora. No tienes que manejarlo a solas.</strong><p>${suicidal?"Si tienes pensamientos de suicidio o de hacerte daño, llama a la línea *4141. Si no puedes mantenerte a salvo o existe peligro vital, llama al 131 (emergencia médica) o al 133 (seguridad).":"Si estás en peligro inmediato o no puedes mantenerte a salvo, llama al 131 ante una emergencia médica o al 133 ante un peligro de seguridad. Si estás dentro del campus, también puedes llamar a Portería UCN."} Acércate a una persona de confianza y procura no permanecer a solas.</p><div class="crisis-actions">${suicidal?'<a href="tel:*4141" data-resource-contact>*4141 · Prevención del suicidio</a>':""}<a href="tel:131" data-resource-contact>131 · SAMU</a><a href="tel:133" data-resource-contact>133 · Carabineros</a><a href="tel:+56512209891" data-resource-contact>51 220 9891 · Portería UCN</a><a href="tel:+56996689019" data-resource-contact>+56 9 9668 9019 · Jefe de turno</a><a href="tel:6003607777" data-resource-contact>600 360 7777 · Salud Responde</a><button type="button" data-dynamic-page="quick-calls">Llamar a mi contacto de confianza</button></div>`;
  }else{
    notice.innerHTML=`<strong>El malestar que indicaste es alto.</strong><p>La intensidad alta no es por sí sola una emergencia. Te dirigimos a contactos humanos para que elijas apoyo según lo que estás viviendo. Si tienes pensamientos de suicidio o no puedes mantenerte a salvo, activa la ayuda urgente de inmediato.</p><div class="crisis-actions"><a href="tel:6003607777" data-resource-contact>600 360 7777 · Salud Responde</a><a href="tel:+56512209891" data-resource-contact>51 220 9891 · Portería UCN</a><a href="tel:+56996689019" data-resource-contact>+56 9 9668 9019 · Jefe de turno</a><a href="tel:*4141" data-resource-contact>*4141 · Si hay pensamientos suicidas</a><button type="button" data-dynamic-page="quick-calls">Llamar a mi contacto de confianza</button></div>`;
  }
}

  const api = { renderCrisisNotice };
  app.help = api;
  return api;
}
