/*
 * CONTENIDO EDITABLE: emociones, clasificación y recomendaciones.
 * Importante: no agregues emociones positivas a distressEmotions.
 * La intensidad alta sola NO activa una derivación; los indicadores de riesgo explícito sí.
 */
export const emotionLabels = {
  tranquilo: "Tranquilo/a", feliz: "Feliz", motivado: "Motivado/a",
  cansado: "Cansado/a", estresado: "Estresado/a", ansioso: "Ansioso/a",
  angustiado: "Angustiado/a", triste: "Triste", frustrado: "Frustrado/a",
  abrumado: "Abrumado/a", enojado: "Enojado/a", otro: "Otra emoción / No lo sé"
};

export const distressEmotions = new Set([
  "estresado", "ansioso", "angustiado", "triste", "frustrado", "abrumado", "enojado"
]);

export const positiveEmotions = new Set(["tranquilo", "feliz", "motivado"]);

export const emotionSuggestions = {
  estresado: { tool: "ansiedad-anclaje", intro: "Puedes probar el anclaje sensorial para volver la atención al entorno y hacer una pausa antes de continuar." },
  ansioso: { tool: "ansiedad-anclaje", intro: "Puedes probar el anclaje sensorial 5-4-3-2-1. No necesitas controlar la respiración." },
  angustiado: { tool: "angustia-hacer-espacio", intro: "Puedes probar hacer espacio a la emoción: reconocer lo que ocurre sin exigirte que desaparezca." },
  triste: { tool: "angustia-hacer-espacio", intro: "Puedes probar una guía breve para reconocer la emoción y elegir una acción de cuidado pequeña." },
  abrumado: { tool: "sobrecarga-plan", intro: "Puedes ordenar pendientes y escoger un solo siguiente paso manejable." },
  frustrado: { tool: "angustia-hacer-espacio", intro: "Puedes reconocer la frustración y volver a una acción pequeña que esté bajo tu control." },
  enojado: { tool: "angustia-hacer-espacio", intro: "Puedes tomar una pausa, reconocer la emoción y recuperar espacio antes de actuar." },
  cansado: { tool: null, intro: "Puedes realizar una pausa breve y observar tu respiración natural sin forzarla." },
  tranquilo: { tool: null, intro: "No necesitas cambiar cómo te sientes. Puedes mantener este estado con una pausa breve si te resulta útil." },
  feliz: { tool: null, intro: "No necesitas corregir una emoción agradable. Puedes continuar con tu día o hacer una pausa consciente." },
  motivado: { tool: "sobrecarga-plan", intro: "Si tienes una tarea en mente, puedes convertirla en un siguiente paso concreto. También puedes seguir con tu actividad." },
  otro: { tool: null, intro: "Puedes probar una pausa breve, o elegir otra herramienta desde Orientación y estabilización emocional." }
};
