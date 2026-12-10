import test from "node:test";
import assert from "node:assert/strict";
import { exerciseSeries } from "../www/content/exercises.js";
import { orientationTools } from "../www/content/orientation-tools.js";
import { emotionLabels, emotionSuggestions, distressEmotions, positiveEmotions } from "../www/content/emotions.js";
import { evaluateFeelingRouting } from "../www/js/features/feelings-rules.js";

const orientationIds = new Set(orientationTools.map(tool => tool.id));

test("el catálogo de respiración contiene series y pasos válidos", () => {
  assert.ok(exerciseSeries.length > 0);
  for (const series of exerciseSeries) {
    assert.ok(series.id && series.title);
    assert.ok(Array.isArray(series.steps) && series.steps.length > 0);
    for (const step of series.steps) assert.ok(Number(step.seconds) > 0);
  }
});

test("cada emoción tiene una etiqueta y una sugerencia", () => {
  for (const emotion of Object.keys(emotionLabels)) assert.ok(emotionSuggestions[emotion]);
});

test("todas las sugerencias con guía apuntan a una herramienta existente", () => {
  for (const suggestion of Object.values(emotionSuggestions)) {
    if (suggestion.tool) assert.ok(orientationIds.has(suggestion.tool), `Herramienta inexistente: ${suggestion.tool}`);
  }
});

test("emociones positivas no están clasificadas como malestar", () => {
  for (const emotion of positiveEmotions) assert.equal(distressEmotions.has(emotion), false);
});

test("feliz con intensidad 5 no deriva a recursos de crisis", () => {
  assert.deepEqual(evaluateFeelingRouting({ emotion: "feliz", intensity: 5 }), {
    urgent: false, highDistress: false, shouldRedirect: false
  });
});

test("ansioso con intensidad 4 deriva a recursos de ayuda", () => {
  assert.deepEqual(evaluateFeelingRouting({ emotion: "ansioso", intensity: 4 }), {
    urgent: false, highDistress: true, shouldRedirect: true
  });
});

test("riesgo explícito siempre deriva, aun con emoción positiva", () => {
  assert.equal(evaluateFeelingRouting({ emotion: "feliz", intensity: 1, suicidal: true }).shouldRedirect, true);
  assert.equal(evaluateFeelingRouting({ emotion: "tranquilo", intensity: 1, immediateDanger: true }).shouldRedirect, true);
});
