# Vital Code 2.0 — Guía de personalización (arquitectura modular v10)

Esta versión separa **pantallas HTML**, **lógica JavaScript**, **contenido editable**, **estilos CSS** y **servicios**. El archivo `www/index.html` es solo el punto de entrada: no contiene todas las pantallas.

## Empieza aquí

La regla principal de esta arquitectura es sencilla: **contenido en `content/`, estructura visual en `sections/`, apariencia en `css/` y comportamiento en `js/features/`**. Así puedes cambiar textos, ejercicios o estilos sin tocar el funcionamiento interno.

1. Abre `VitalCode2_Capacitor` en Visual Studio Code.
2. Lee esta guía.
3. Para cambiar textos o estructura visual, edita `www/sections/`.
4. Para cambiar ejercicios o herramientas, edita `www/content/`.
5. Para cambiar colores, edita `www/css/00-foundation.css`.
6. Evita modificar `www/js/` y `firebase/` salvo que quieras cambiar el comportamiento de la aplicación.

## Mapa del proyecto

```text
VitalCode2_Capacitor/
├── capacitor.config.json       # Identidad y configuración de Capacitor
├── firebase/firestore.rules    # Reglas de seguridad de Firestore
├── GUIA_PERSONALIZACION.md     # Esta guía
├── tests/                      # Pruebas automatizadas
└── www/
    ├── index.html              # Shell: encabezado, pie y accesos permanentes
    ├── styles.css              # Agregador de hojas CSS
    ├── sections/               # Un archivo HTML por pantalla
    ├── content/                # Datos y textos editables
    ├── css/                    # Estilos agrupados por área
    ├── js/
    │   ├── app.js              # Orquestador de inicio
    │   ├── core/               # Utilidades y carga de pantallas
    │   └── features/           # Un módulo por funcionalidad
    ├── firebase-config.js      # Configuración pública del proyecto Firebase
    └── firebase-sync.js        # Adaptador de sincronización
```

## Dónde editar cada parte

| Quieres personalizar | Archivo |
|---|---|
| Inicio, encabezado, botones y texto principal | `www/sections/home.html` |
| Pantalla de respiración y catálogo visual | `www/sections/breathing.html` |
| Temporizador y comportamiento de respiración | `www/js/features/breathing.js` |
| Series, ejercicios, duración, fases e imágenes | `www/content/exercises.js` |
| Orientación y herramientas emocionales | `www/sections/orientation.html` |
| Pasos y contenido de cada herramienta | `www/content/orientation-tools.js` |
| Pregunta emocional y diario personal | `www/sections/feelings.html` |
| Etiquetas y sugerencias por emoción | `www/content/emotions.js` |
| Criterios de derivación emocional | `www/js/features/feelings.js` |
| Contactos, números, enlaces y formularios UCN | `www/sections/help.html` |
| Contactos de marcación rápida | `www/sections/quick-calls.html` y `www/js/features/contacts.js` |
| Información y fundamentos | `www/content/information.js` |
| Indicadores del piloto | `functions/lib/global-aggregation.cjs` y `functions/scripts/export-global-indicators.cjs` (no existe sección visual de estadísticas en la app) |
| Configuración y consentimiento | `www/sections/settings.html` y `www/js/features/settings.js` |
| Paleta de colores, tipografía y medidas globales | `www/css/00-foundation.css` |
| Estilos de respiración | `www/css/01-home-breathing.css` |
| Estilos de orientación | `www/css/02-orientation.css` |
| Estilos de emociones y ayuda | `www/css/03-feelings-help.css` |
| Estilos de diario, contactos y Firebase | `www/css/04-records-contacts-firebase.css` |
| Credenciales públicas Firebase | `www/firebase-config.js` |
| Sincronización Firebase | `www/firebase-sync.js` |
| Reglas de Firestore | `firebase/firestore.rules` |

## Cómo funciona la carga

- `www/index.html` carga Firebase y el módulo principal `www/js/app.js`.
- `www/js/core/section-loader.js` obtiene las pantallas de `www/sections/` y las inserta antes de inicializar los módulos.
- `www/js/app.js` es el **orquestador**: inicializa servicios y funcionalidades en orden. No coloques aquí contenido de pantallas ni reglas de negocio.
- Cada archivo de `www/js/features/` contiene una responsabilidad concreta y expone una función `init...Feature(app)`.
- `www/js/core/dom.js` concentra utilidades DOM compartidas.
- `www/styles.css` solo importa los archivos CSS por orden.

## Reglas de personalización

- Para cambiar solo textos o contenido, trabaja primero en `sections/` o `content/`; no modifiques los controladores.
- Para cambiar únicamente el aspecto, edita los archivos de `css/`. Las variables globales de color, tipografía y superficies están al inicio de `00-foundation.css`.
- Para cambiar una interacción, modifica el módulo correspondiente de `js/features/` y añade o ajusta una prueba en `tests/`.
- Mantén los nombres de los archivos y las exportaciones ES Modules. No uses variables globales nuevas en `window` salvo que exista una razón de integración.
- Conserva la secuencia de inicialización de `js/app.js`: los módulos de métricas y servicios se inicializan antes de las funciones que dependen de ellos.

## Añadir o cambiar un ejercicio

Edita `www/content/exercises.js`. Cada serie usa `id`, `title`, `duration`, `desc`, `recommendedFor` y `steps`. En cada paso configura `seconds`, `phases`, `orbMode` y `repeatPhases`. Las imágenes deben estar dentro de `www/assets/` y sus rutas deben ser relativas a `www/`, por ejemplo `assets/exercises/illustrations/diafragma.svg`.

## Añadir o cambiar una herramienta emocional

Edita `www/content/orientation-tools.js`. Mantén identificadores estables (`id`) porque `www/content/emotions.js` referencia esos IDs para las sugerencias. Los campos `guideSteps`, `rationale`, `mechanism` y `sources` separan instrucciones, fundamento y referencias.

## Personalizar las emociones

Edita `www/content/emotions.js`. No agregues emociones positivas a `distressEmotions`. La derivación automática por intensidad 4–5 solo aplica a emociones clasificadas como malestar. Los indicadores explícitos de riesgo se procesan por separado. Cualquier cambio en este criterio debe acompañarse de pruebas de casos positivos, negativos, intensidad baja/alta y riesgo explícito.

## Personalizar contactos

Edita `www/sections/help.html`. Verifica cada teléfono, horario y enlace en una fuente oficial antes de publicarlo. Mantén separados los teléfonos de emergencia, líneas de orientación, recursos de protección y formularios. Los formularios no deben presentarse como canales de emergencia.

## Cambiar la apariencia

Edita `www/css/00-foundation.css`. Las variables CSS de `:root` controlan los colores y `body.dark` define los equivalentes del modo oscuro. `www/styles.css` es agregador: conserva el orden de los `@import` para evitar cambios inesperados de cascada.

## Ejecutar localmente

Desde la carpeta del proyecto:

```powershell
py -m http.server 8080 --directory www
```

Abre `http://localhost:8080`. No abras `index.html` con doble clic: la carga de módulos y pantallas utiliza `fetch`, por lo que necesita un servidor HTTP o Capacitor.

## Actualizar Android

Después de editar archivos dentro de `www/`:

```powershell
npx cap sync android
npx cap open android
```

Genera el APK desde Android Studio o usa el script npm disponible si Gradle y Android SDK ya están configurados.

## Reglas que conviene respetar

- No cambies los IDs de HTML (`id="..."`) sin actualizar el módulo que los usa.
- No cambies los `data-*` usados por los eventos (`data-page`, `data-series`, `data-feedback`, etc.) sin revisar `www/js/features/`.
- No guardes diario emocional ni teléfonos personales en Firebase. En esta versión permanecen en el dispositivo.
- No reemplaces las reglas Firestore por reglas públicas.
- No agregues dependencias externas sin revisar compatibilidad con Capacitor.
- Tras cambios en archivos estáticos, actualiza el service worker si agregas rutas nuevas a la app.

## Pruebas automáticas

Desde la carpeta raíz del proyecto ejecuta:

```powershell
npm test
```

Las pruebas verifican que los catálogos tengan estructura válida, que las sugerencias apunten a herramientas existentes y que los casos de derivación (incluido «feliz 5») respeten la lógica definida.
