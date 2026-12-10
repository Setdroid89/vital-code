import { distressEmotions } from "../../content/emotions.js";

/**
 * Regla pura de derivación emocional.
 * - Riesgo explícito: siempre deriva, sin importar emoción o intensidad.
 * - Malestar alto: deriva solo si la emoción está en distressEmotions y la intensidad es 4 o 5.
 * - Emociones positivas intensas no se clasifican como crisis.
 */
export function evaluateFeelingRouting({ emotion, intensity, suicidal = false, immediateDanger = false } = {}) {
  const level = Number(intensity);
  const urgent = Boolean(suicidal || immediateDanger);
  const highDistress = distressEmotions.has(emotion) && Number.isInteger(level) && level >= 4;
  return { urgent, highDistress, shouldRedirect: urgent || highDistress };
}
