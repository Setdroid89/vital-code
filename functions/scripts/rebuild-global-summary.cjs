"use strict";

// Inicialización puntual del documento público agregado.
// Se ejecuta localmente con Google Application Default Credentials (ADC).
// No incorpora UID, emociones individuales, diarios ni contactos personales.

const fs = require("node:fs");
const path = require("node:path");
const { applicationDefault, initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { aggregateDocuments } = require("../lib/global-aggregation.cjs");

async function main() {
  const projectRoot = path.resolve(__dirname, "../..");
  const firebaseRc = JSON.parse(fs.readFileSync(path.join(projectRoot, ".firebaserc"), "utf8"));
  const projectId = process.env.GCLOUD_PROJECT || firebaseRc.projects?.default;
  if (!projectId) throw new Error("No se pudo determinar el ID del proyecto Firebase.");

  initializeApp({ credential: applicationDefault(), projectId });
  const db = getFirestore();
  const sourceSnapshot = await db.collection("pilot_metrics").get();
  const summary = aggregateDocuments(sourceSnapshot.docs.map(document => document.data()));
  summary.updatedAt = FieldValue.serverTimestamp();
  summary.source = "server-aggregate";

  await db.collection("public_metrics").doc("current").set(summary);
  process.stdout.write(`Resumen global creado en projects/${projectId}/databases/(default)/documents/public_metrics/current\n`);
  process.stdout.write(`Instalaciones agregadas: ${summary.installationsCount}\n`);
  process.stdout.write(`Sesiones acumuladas: ${summary.sessionCount}\n`);
}

main().catch(error => {
  process.stderr.write(`No se pudo crear el resumen global: ${error.message}\n`);
  process.exitCode = 1;
});
