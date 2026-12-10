# Indicadores de Vital Code 2.0

Los indicadores se calculan leyendo la colección `pilot_metrics` de Cloud Firestore. La app ya no incluye una sección de estadísticas ni un panel de administración.

## Indicadores generados

1. **Derivaciones ante malestar intenso:** derivaciones registradas / registros de malestar intenso. Meta: 100%; se informa el resultado real y no se fuerza.
2. **Acceso a recursos de ayuda:** instalaciones que abrieron Ayuda al menos una vez / instalaciones con documento de métricas y consentimiento.
3. **Contactos utilizados:** visitas a Ayuda en las que se seleccionó un contacto / total de visitas a Ayuda.
4. **Utilidad percibida por funcionalidad:** valoraciones positivas / total de valoraciones, calculado por separado para respiración, orientación, identificación emocional y recursos de ayuda.
5. **Usuarios recurrentes:** instalaciones con más de una sesión / instalaciones con documento de métricas. Como el UID es anónimo por instalación, no equivale a personas únicas.

Los porcentajes se escriben en `public_metrics/current.indicators` y se actualizan cuando cambia un documento de `pilot_metrics`.

## Desplegar la agregación automática

Desde la raíz del proyecto:

```powershell
npm install -g firebase-tools
firebase login
firebase use ids-vitalcode
npm --prefix functions install
firebase deploy --only firestore:rules,functions
```

Cloud Functions requiere el plan Blaze con facturación habilitada. Configura alertas de presupuesto.

## Inicializar con datos ya existentes

El trigger comienza a ejecutarse con nuevos cambios. Para reconstruir el documento global con los registros que ya existían antes del despliegue, instala Google Cloud CLI, inicia sesión con una cuenta que tenga acceso de lectura y escritura de datos de Firestore y ejecuta:

```powershell
gcloud auth application-default login
npm --prefix functions run rebuild-global
```

## Exportar Excel leyendo Firestore

El script `scripts/export-global-indicators.cjs` consulta directamente todos los documentos de `pilot_metrics`, calcula los cinco indicadores y genera un Excel agregado sin UID ni datos sensibles individuales. Ejecuta:

```powershell
gcloud auth application-default login
npm --prefix functions run export-indicators
```

El archivo se guarda en `exports/` en la raíz del proyecto. La cuenta utilizada necesita permiso de lectura de documentos de Firestore.

## Seguridad y privacidad

- Los estudiantes solo pueden leer su propio documento en `pilot_metrics/{uid}`.
- Ningún cliente puede listar la colección `pilot_metrics`.
- Todos pueden leer solo `public_metrics/current`, que contiene contadores globales agregados; solo Cloud Functions (Admin SDK) lo actualiza.
- No se incluyen diarios emocionales, emoción individual, intensidad ni contactos personales.
- Los datos representan instalaciones que aceptaron el registro, no necesariamente personas únicas.
- Los documentos son acumulativos; no contienen un evento fechado por cada sesión, por lo que no se puede filtrar un periodo arbitrario sin instrumentar una serie temporal nueva.
