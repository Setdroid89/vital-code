import { $, escapeHTML } from "../core/dom.js";

/** Contactos personales de marcación rápida. Nunca se envían a Firebase ni a Supabase. */
export function initContactsFeature(app) {
  const PERSONAL_CONTACTS_KEY = "vc-private-quick-contacts-v1";

function readSavedContacts(){
  try{const value=JSON.parse(localStorage.getItem(PERSONAL_CONTACTS_KEY)||"[]");return Array.isArray(value)?value.filter(x=>x&&typeof x.name==="string"&&typeof x.phone==="string"):[];}catch(_){return [];}
}
function normalizePhone(value){return String(value||"").trim().replace(/[\s().-]/g,"");}
function renderSavedContacts(){
  const panel=$("#savedContactsList");if(!panel)return;
  const contacts=readSavedContacts();
  if(!contacts.length){panel.innerHTML='<div class="empty-history"><strong>No hay contactos guardados.</strong><p>Agrega una persona de confianza para tener su número disponible en el botón permanente «Llamar».</p></div>';return;}
  panel.innerHTML=contacts.map(contact=>`<article class="saved-contact-card"><div class="saved-contact-icon" aria-hidden="true">☎</div><div class="saved-contact-info"><strong>${escapeHTML(contact.name)}</strong><small>${escapeHTML(contact.phone)}</small><a class="call-button" href="tel:${escapeHTML(normalizePhone(contact.phone))}" >Llamar ahora</a></div><button class="icon-delete-contact" type="button" data-delete-contact="${escapeHTML(contact.id)}" aria-label="Eliminar ${escapeHTML(contact.name)}">×</button></article>`).join("");
}
const quickContactForm=$("#quickContactForm");
if(quickContactForm)quickContactForm.addEventListener("submit",event=>{
  event.preventDefault();
  const name=$("#quickContactName").value.trim(),phone=$("#quickContactPhone").value.trim(),normalized=normalizePhone(phone);
  const digits=normalized.replace(/\D/g,"");
  if(!name||digits.length<7||!/^[+\d*#]+$/.test(normalized)){window.alert("Ingresa un nombre y un teléfono válido. Incluye el código de país cuando corresponda.");return;}
  const contacts=readSavedContacts();
  if(contacts.length>=10){window.alert("Puedes guardar hasta 10 contactos de confianza.");return;}
  contacts.push({id:(window.crypto?.randomUUID?.()||`c-${Date.now()}-${Math.random().toString(16).slice(2)}`),name,phone});
  try{localStorage.setItem(PERSONAL_CONTACTS_KEY,JSON.stringify(contacts));quickContactForm.reset();renderSavedContacts();}
  catch(_){window.alert("No fue posible guardar el contacto en este dispositivo.");}
});

  function deleteContact(id) {
    const contacts = readSavedContacts().filter(item => item.id !== id);
    try { localStorage.setItem(PERSONAL_CONTACTS_KEY, JSON.stringify(contacts)); renderSavedContacts(); }
    catch (_) { }
  }

  const api = { readSavedContacts, renderSavedContacts, deleteContact };
  app.contacts = api;
  return api;
}
