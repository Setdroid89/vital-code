# Guía de ejercicios de respiración — Vital Code 2.0

La funcionalidad está separada en tres partes:

- `www/content/exercises.js`: series, ejercicios, duración, recomendaciones, fases, instrucciones e imágenes. Este es el archivo que debes editar para personalizar el contenido.
- `www/sections/breathing.html` y `www/sections/exercise.html`: estructura de las pantallas.
- `www/js/features/breathing.js`: representación de las series, temporizador, progreso y orbe respiratorio.
- `www/css/01-home-breathing.css`: apariencia de inicio, tarjetas y ejercicios de respiración.

Para añadir o modificar textos, tiempos o instrucciones, edita primero `www/content/exercises.js`. No necesitas modificar el temporizador. Las rutas de imágenes deben ser relativas a `www/`, por ejemplo `assets/exercises/illustrations/diafragma.svg`.

Consulta `GUIA_PERSONALIZACION.md` para conocer el orden de carga, ejecutar las pruebas y actualizar la aplicación Android.
