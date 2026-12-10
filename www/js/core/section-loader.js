const SECTION_FILES = [
  "home.html", "breathing.html", "exercise.html", "information.html",
  "orientation.html", "feelings.html", "help.html", "quick-calls.html",
  "settings.html"
];

async function fetchText(path) {
  const response = await fetch(path, { cache: "no-cache" });
  if (!response.ok) throw new Error(`No se pudo cargar ${path} (HTTP ${response.status}).`);
  return response.text();
}

/** Carga las pantallas HTML antes de inicializar sus controladores. */
export async function loadSections() {
  const main = document.querySelector("#appMain");
  const overlays = document.querySelector("#appOverlays");
  if (!main || !overlays) throw new Error("Falta #appMain o #appOverlays en index.html.");

  const [pages, consentDialog] = await Promise.all([
    Promise.all(SECTION_FILES.map(file => fetchText(`sections/${file}`))),
    fetchText("sections/consent-dialog.html")
  ]);

  main.innerHTML = pages.join("\n");
  overlays.innerHTML = consentDialog;
}
