const CACHE = "vital-code-2-v13-supabase-indicators-v4";
const FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.webmanifest",
  "./firebase-config.js",
  "./firebase-sync.js",
  "./supabase-config.js",
  "./supabase-sync.js",
  "./sections/home.html",
  "./sections/breathing.html",
  "./sections/exercise.html",
  "./sections/settings.html",
  "./sections/information.html",
  "./sections/orientation.html",
  "./sections/feelings.html",
  "./sections/quick-calls.html",
  "./sections/help.html",
  "./sections/consent-dialog.html",
  "./content/exercises.js",
  "./content/orientation-tools.js",
  "./content/information.js",
  "./content/emotions.js",
  "./content/feature-labels.js",
  "./js/app.js",
  "./js/core/dom.js",
  "./js/core/section-loader.js",
  "./js/features/home.js",
  "./js/features/navigation.js",
  "./js/features/breathing.js",
  "./js/features/orientation.js",
  "./js/features/information.js",
  "./js/features/metrics.js",
  "./js/features/feelings.js",
  "./js/features/feelings-rules.js",
  "./js/features/help.js",
  "./js/features/contacts.js",
  "./js/features/settings.js",
  "./js/features/global-indicators.js",
  "./js/features/events.js",
  "./css/00-foundation.css",
  "./css/01-home-breathing.css",
  "./css/02-orientation.css",
  "./css/03-feelings-help.css",
  "./css/04-records-contacts-firebase.css",
  "./assets/icon.svg",
  "./assets/exercises/illustrations/postura.svg",
  "./assets/exercises/illustrations/diafragma.svg",
  "./assets/exercises/illustrations/relajacion.svg",
  "./assets/exercises/illustrations/escaneo.svg",
  "./assets/exercises/illustrations/cuadrada.svg"
];

self.addEventListener("install", event => {
  // Activa la versión nueva sin esperar a que se cierren todas las pestañas.
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key !== CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request)));
});
