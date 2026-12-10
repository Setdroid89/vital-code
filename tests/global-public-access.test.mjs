import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");
const require = createRequire(import.meta.url);
const { aggregateDocuments } = require("../functions/lib/global-aggregation.cjs");

test("cualquier usuario puede leer únicamente el resumen agregado público", () => {
  const rules = read("firebase/firestore.rules");
  const block = rules.slice(rules.indexOf("match /public_metrics/"));
  assert.match(block, /allow get: if summaryId == 'current';/);
  assert.match(block, /allow list: if false;/);
  assert.match(block, /allow create, update, delete: if false;/);
  assert.doesNotMatch(block, /request\.auth/);
});

test("las instalaciones no pueden consultar los documentos de otros usuarios", () => {
  const rules = read("firebase/firestore.rules");
  const block = rules.slice(rules.indexOf("match /pilot_metrics/"), rules.indexOf("match /public_metrics/"));
  assert.match(block, /allow get: if owner\(\);/);
  assert.match(block, /allow list: if false;/);
});

test("el agregador solo publica contadores y no incorpora identificadores ni datos sensibles", () => {
  const summary = aggregateDocuments([
    {
      uid: "uid-no-debe-publicarse",
      metrics: {
        sessionCount: 3,
        resourcesUser: true,
        resourcesVisits: 2,
        resourceVisitsWithContact: 1,
        contactsSelected: 1,
        intenseCheckins: 2,
        intenseRedirects: 2,
        featureUses: { breathing: 2, orientation: 1, feelings: 3, resources: 2 },
        feedback: { breathing: { positive: 1, total: 1 } }
      },
      privateEmotionDiary: ["no publicar"],
      phone: "+56000000000"
    },
    { metrics: { sessionCount: 1 } }
  ]);
  assert.equal(summary.installationsCount, 2);
  assert.equal(summary.sessionCount, 4);
  assert.equal(summary.resourcesUsers, 1);
  assert.equal(summary.featureUses.breathing, 2);
  assert.equal(summary.featureUses.feelings, 3);
  assert.equal("uid" in summary, false);
  assert.equal("phone" in summary, false);
  assert.equal("privateEmotionDiary" in summary, false);
  assert.ok(summary.indicators);
  assert.ok(summary.indicators.intenseDistressReferrals);
  assert.ok(summary.indicators.helpResourceAccess);
  assert.ok(summary.indicators.contactsUsed);
  assert.ok(summary.indicators.perceivedUtilityByFeature);
  assert.ok(summary.indicators.returningUsers);
});

test("existe un script seguro para inicializar el resumen con datos preexistentes", () => {
  const script = read("functions/scripts/rebuild-global-summary.cjs");
  assert.match(script, /applicationDefault\(\)/);
  assert.match(script, /collection\("pilot_metrics"\)/);
  assert.match(script, /collection\("public_metrics"\)\.doc\("current"\)\.set/);
  assert.match(script, /aggregateDocuments/);
});
