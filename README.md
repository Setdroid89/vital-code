# Vital Code 2.0 — arquitectura modular v13

Aplicación web adaptable y empaquetable con Capacitor para Android. La app ya no muestra una sección de estadísticas. La captura de contadores continúa en segundo plano, de forma opcional y con consentimiento, para calcular los indicadores del piloto mediante lectura de Cloud Firestore.

## Empieza aquí

Lee **[GUIA_PERSONALIZACION.md](GUIA_PERSONALIZACION.md)** antes de modificar el proyecto.

- **Entrada HTML:** `www/index.html`
- **Pantalla de inicio:** `www/sections/home.html`
- **Pantallas:** `www/sections/`
- **Contenido editable:** `www/content/`
- **Estilos:** `www/css/` y `www/styles.css`
- **Controladores:** `www/js/features/`
- **Orquestador:** `www/js/app.js`
- **Firebase:** `www/firebase-config.js`, `www/firebase-sync.js` y `firebase/firestore.rules`
- **Cálculo de indicadores:** `functions/lib/global-aggregation.cjs`
- **Exportación Excel desde Firestore:** `functions/scripts/export-global-indicators.cjs`
- **Pruebas:** `tests/`

## Ejecutar y probar la aplicación

Desde la carpeta del proyecto:

```powershell
npm test
py -m http.server 8080 --directory www
```

Abre `http://localhost:8080`. Para Android, ejecuta `npx cap sync android` después de modificar archivos de `www/`.

El diario emocional y los contactos personales permanecen únicamente en el dispositivo. Los contadores de uso y utilidad solo se registran cuando la persona ha aceptado el consentimiento correspondiente.

## Indicadores calculados desde Firestore

Cloud Functions lee todos los documentos de `pilot_metrics`, agrega los contadores y guarda los resultados en `public_metrics/current.indicators`. Los cinco indicadores son:

1. **Porcentaje de derivaciones ante malestar intenso:** derivaciones exitosas a Ayuda / registros de malestar intenso. Meta: 100%. Se informa el valor real; un denominador sin registros se muestra como “Sin datos”.
2. **Porcentaje de acceso a recursos de ayuda:** instalaciones que abrieron Ayuda al menos una vez / instalaciones con documento de métricas y consentimiento.
3. **Porcentaje de contactos utilizados:** visitas a Ayuda en las que se seleccionó un recurso de contacto / total de visitas a Ayuda.
4. **Porcentaje de utilidad percibida por funcionalidad:** valoraciones positivas / total de valoraciones, desglosado para cada una de las cuatro funcionalidades.
5. **Porcentaje de usuarios recurrentes:** instalaciones con más de una sesión / instalaciones con documento de métricas. El UID es anónimo por instalación, por lo que no representa personas únicas verificadas.

Los indicadores se calculan sobre contadores acumulados. No se conservan eventos fechados de cada sesión, por lo que no puede reconstruirse un rango temporal arbitrario del piloto sin ampliar el modelo de datos.

## Desplegar y reconstruir el agregado

Las funciones utilizan Node.js 22 y la región `southamerica-west1`. Confirma que la región corresponda a tu Firestore. Cloud Functions requiere el plan Blaze; configura alertas de presupuesto.

Desde la raíz del proyecto:

```powershell
npm install -g firebase-tools
firebase login
firebase use ids-vitalcode
npm --prefix functions install
firebase deploy --only firestore:rules,functions
```

Después del despliegue, reconstruye una vez el resumen para incluir documentos que ya existían antes de activar el trigger:

```powershell
gcloud auth application-default login
npm --prefix functions run rebuild-global
```

El trigger `onPilotMetricsWritten` mantendrá `public_metrics/current` actualizado ante nuevas escrituras o modificaciones en `pilot_metrics`.

## Generar el Excel global

El Excel se genera mediante lectura directa de Firestore desde un equipo autorizado. Instala Google Cloud CLI, inicia sesión con una cuenta que tenga permiso de lectura de datos de Firestore y ejecuta:

```powershell
gcloud auth application-default login
npm --prefix functions run export-indicators
```

El archivo se guarda en `exports/VitalCode_Indicadores_Globales_FECHA.xlsx`. Incluye indicadores globales, utilidad por funcionalidad, datos base de cálculo y metodología. No exporta UID, diarios emocionales, emociones individuales, intensidades ni contactos personales.

## Seguridad y alcance

- Cada instalación solo puede consultar y modificar su propio documento `pilot_metrics/{uid}`.
- Los clientes no pueden listar la colección `pilot_metrics`.
- Todos pueden leer únicamente `public_metrics/current`, que contiene resultados agregados sin identificadores.
- Solo Cloud Functions con Admin SDK puede escribir el documento agregado.
- El indicador de recurrencia es por instalación y no por persona única.
- El consentimiento pausado detiene nuevas capturas, pero los registros históricos no se eliminan automáticamente. La política de retención debe definirse antes del piloto.
