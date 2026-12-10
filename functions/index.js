"use strict";

const { onDocumentWritten } = require("firebase-functions/v2/firestore");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { aggregateDocuments } = require("./lib/global-aggregation.cjs");

initializeApp();

const db = getFirestore();
const REGION = "southamerica-west1";
const SOURCE_COLLECTION = "pilot_metrics";
const PUBLIC_COLLECTION = "public_metrics";
const PUBLIC_DOC = "current";

async function rebuildGlobalSummary() {
  const snapshot = await db.collection(SOURCE_COLLECTION).get();
  const summary = aggregateDocuments(snapshot.docs.map(document => document.data()));
  summary.updatedAt = FieldValue.serverTimestamp();
  summary.source = "server-aggregate";
  await db.collection(PUBLIC_COLLECTION).doc(PUBLIC_DOC).set(summary);
  return { installationsCount: summary.installationsCount, updated: true };
}

exports.onPilotMetricsWritten = onDocumentWritten(
  { document: `${SOURCE_COLLECTION}/{installationId}`, region: REGION, retry: true },
  async () => {
    // Recalcula desde la colección fuente; nunca publica UID ni datos emocionales individuales.
    await rebuildGlobalSummary();
  }
);
