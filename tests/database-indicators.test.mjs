import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const require = createRequire(import.meta.url);
const { aggregateDocuments, calculateIndicators } = require("../functions/lib/global-aggregation.cjs");

test("la UI de indicadores lee solo el agregado global (get_global_indicators) y nunca pilot_metrics", () => {
  const controller = read("www/js/features/global-indicators.js");
  const settings = read("www/sections/settings.html");
  const app = read("www/js/app.js");
  const navigation = read("www/js/features/navigation.js");
  const supabase = read("www/supabase-sync.js");
  const firebase = read("www/firebase-sync.js");

  // La tarjeta vive en Ajustes y el controlador se inicializa desde app.js.
  assert.match(settings, /Indicadores del piloto/);
  assert.match(settings, /id="globalIndicatorsRefresh"/);
  assert.match(app, /initGlobalIndicatorsFeature\(app\)/);

  // El controlador solo usa getGlobalMetrics() y no accede a datos individuales.
  assert.match(controller, /window\.VitalSupabase\.getGlobalMetrics\(\)/);
  assert.doesNotMatch(controller, /pilot_metrics|loadMetrics|saveMetrics|\.collection\(|firestore\(|\/rest\/v1|\buid\b/i);

  // La carga ocurre al abrir Ajustes, no al iniciar la aplicación.
  assert.match(navigation, /id==="settings"\)\{[^}]*app\.globalIndicators\?\.load\(\)/);
  assert.doesNotMatch(app, /globalIndicators\.(load|refresh)\(|getGlobalMetrics/);

  // En Supabase, getGlobalMetrics() solo llama a la función agregada, sin sesión.
  const start = supabase.indexOf("async function getGlobalMetrics()");
  const body = supabase.slice(start, supabase.indexOf("\n  }\n", start));
  assert.match(body, /request\("\/rest\/v1\/rpc\/get_global_indicators", \{ body: \{\} \}\)/);
  assert.doesNotMatch(body, /token|ensureSession|pilot_metrics/);

  // La app solo usa funciones RPC: nunca consulta tablas directamente.
  const restPaths = [...supabase.matchAll(/"(\/rest\/v1\/[^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(restPaths.sort(), ["/rest/v1/rpc/get_global_indicators", "/rest/v1/rpc/get_my_metrics", "/rest/v1/rpc/save_my_metrics"]);
  assert.doesNotMatch(supabase, /pilot_metrics|"sb_secret_|"eyJ/);

  // El adaptador Firebase (que se mantiene en paralelo) sigue leyendo solo public_metrics/current.
  const fbStart = firebase.indexOf("async function getGlobalMetrics()");
  const fbBody = firebase.slice(fbStart, firebase.indexOf("\n  }\n", fbStart));
  assert.match(fbBody, /db\.collection\(PUBLIC_COLLECTION\)\.doc\(PUBLIC_DOCUMENT\)\.get\(\)/);
  assert.doesNotMatch(fbBody, /\bCOLLECTION\b|pilot_metrics|currentUid|ensurePrivateInitialized/);
});

test("la aplicación conserva la captura de métricas aunque no tenga pantalla de estadísticas", () => {
  const metrics = read("www/js/features/metrics.js");
  const feelings = read("www/js/features/feelings.js");
  assert.match(metrics, /trackResourceVisit/);
  assert.match(metrics, /recordUtilityFeedback/);
  assert.match(feelings, /intenseCheckins/);
  assert.match(feelings, /intenseRedirects/);
});

test("el cálculo global produce los cinco indicadores y desglosa utilidad por funcionalidad", () => {
  const summary = aggregateDocuments([
    { metrics: { sessionCount: 2, resourcesUser: true, resourcesVisits: 4, resourceVisitsWithContact: 3, intenseCheckins: 2, intenseRedirects: 2, featureUses: { breathing: 3, orientation: 2, feelings: 1, resources: 4 }, feedback: { breathing: { positive: 3, total: 4 }, orientation: { positive: 1, total: 2 }, feelings: { positive: 1, total: 1 }, resources: { positive: 2, total: 4 } } } },
    { metrics: { sessionCount: 1, resourcesUser: false, resourcesVisits: 1, resourceVisitsWithContact: 0, intenseCheckins: 1, intenseRedirects: 1, featureUses: {}, feedback: {} } },
  ]);
  const indicators = summary.indicators;
  assert.equal(indicators.intenseDistressReferrals.percentage, 100);
  assert.equal(indicators.intenseDistressReferrals.targetMet, true);
  assert.equal(indicators.helpResourceAccess.percentage, 50);
  assert.equal(indicators.contactsUsed.percentage, 60);
  assert.equal(indicators.perceivedUtilityByFeature.breathing.percentage, 75);
  assert.equal(indicators.returningUsers.percentage, 50);
});

test("un denominador cero se informa como Sin datos y no como 0% o 100%", () => {
  const summary = aggregateDocuments([]);
  const indicators = calculateIndicators(summary);
  assert.equal(indicators.intenseDistressReferrals.percentage, null);
  assert.equal(indicators.intenseDistressReferrals.targetMet, false);
  assert.equal(indicators.helpResourceAccess.percentage, null);
  assert.equal(indicators.contactsUsed.percentage, null);
  assert.equal(indicators.returningUsers.percentage, null);
});

test("el agregador no incluye UID ni datos emocionales individuales", () => {
  const summary = aggregateDocuments([{ uid: "secreto", mood: [{ emotion: "ansioso", intensity: 5 }], phone: "123", metrics: { sessionCount: 1 } }]);
  assert.equal("uid" in summary, false);
  assert.equal("mood" in summary, false);
  assert.equal("phone" in summary, false);
  assert.ok(summary.indicators);
});

test("los riesgos explícitos se derivan, pero solo el malestar alto forma parte del denominador de ese indicador", () => {
  const rules = read("www/js/features/feelings-rules.js");
  const handler = read("www/js/features/feelings.js");
  assert.match(rules, /urgent, highDistress, shouldRedirect/);
  assert.match(handler, /if\(highDistress\) app\.metrics\.updateMetric\(data=>\{data\.intenseCheckins\+=1;\}\)/);
  assert.match(handler, /if\(highDistress && \$\("#resources"\)\?\.classList\.contains\("active"\)\)/);
});

test("existe un exportador Excel que lee directamente pilot_metrics", () => {
  const script = read("functions/scripts/export-global-indicators.cjs");
  assert.match(script, /applicationDefault\(\)/);
  assert.match(script, /collection\("pilot_metrics"\)\.get\(\)/);
  assert.match(script, /workbook\.xlsx\.writeFile/);
  assert.doesNotMatch(script, /doc\.id|UID seudónimo|\["\']uid["\']/i);
});
