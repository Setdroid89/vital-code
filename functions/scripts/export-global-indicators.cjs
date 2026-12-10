"use strict";

// Lee directamente pilot_metrics en Firestore y genera un Excel consolidado sin datos identificables.
const fs = require("node:fs");
const path = require("node:path");
const { applicationDefault, initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const ExcelJS = require("exceljs");
const { FEATURES, FEATURE_LABELS, aggregateDocuments, calculateIndicators } = require("../lib/global-aggregation.cjs");

function percentCell(value) {
  return value === null ? "Sin datos" : value / 100;
}

function styleSheet(sheet) {
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.getRow(1).eachCell(cell => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF205B50" } };
    cell.alignment = { vertical: "middle", wrapText: true };
  });
  sheet.getRow(1).height = 32;
  sheet.columns.forEach(column => { column.width = Math.min(Math.max(column.width || 16, 16), 48); });
  sheet.autoFilter = { from: "A1", to: `${sheet.getColumn(sheet.columnCount).letter}1` };
}

function addIndicatorRow(sheet, label, item, definition, target = null) {
  const row = sheet.addRow([label, item.percentage === null ? "Sin datos" : item.percentage / 100, item.numerator, item.denominator, target === null ? "No aplica" : `${target}%`, item.targetMet === undefined ? "No aplica" : (item.targetMet ? "Cumple" : "No cumple"), definition]);
  if (item.percentage !== null) row.getCell(2).numFmt = "0.00%";
}

async function main() {
  const projectRoot = path.resolve(__dirname, "../..");
  const firebaseRc = JSON.parse(fs.readFileSync(path.join(projectRoot, ".firebaserc"), "utf8"));
  const projectId = process.env.GCLOUD_PROJECT || firebaseRc.projects?.default;
  if (!projectId) throw new Error("No se pudo determinar el proyecto Firebase.");

  initializeApp({ credential: applicationDefault(), projectId });
  const db = getFirestore();
  const snapshot = await db.collection("pilot_metrics").get();
  const summary = aggregateDocuments(snapshot.docs.map(document => document.data()));
  const indicators = calculateIndicators(summary);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Vital Code 2.0";
  workbook.subject = "Indicadores globales del piloto";
  workbook.created = new Date();

  const mainSheet = workbook.addWorksheet("Indicadores globales");
  mainSheet.addRow(["Indicador", "Porcentaje", "Numerador", "Denominador", "Meta", "Resultado", "Definición"]);
  addIndicatorRow(mainSheet, "Derivaciones ante malestar intenso", indicators.intenseDistressReferrals, "Derivaciones correctas a Ayuda / registros de malestar intenso", 100);
  addIndicatorRow(mainSheet, "Acceso a recursos de ayuda", indicators.helpResourceAccess, "Instalaciones que abrieron Ayuda al menos una vez / instalaciones registradas con consentimiento");
  addIndicatorRow(mainSheet, "Contactos utilizados", indicators.contactsUsed, "Visitas a Ayuda con selección de un contacto / total de visitas a Ayuda");
  addIndicatorRow(mainSheet, "Usuarios recurrentes por instalación", indicators.returningUsers, "Instalaciones con más de una sesión / instalaciones registradas con consentimiento");
  for (const feature of FEATURES) {
    addIndicatorRow(mainSheet, `Utilidad percibida · ${FEATURE_LABELS[feature]}`, indicators.perceivedUtilityByFeature[feature], "Valoraciones positivas / total de valoraciones de esta funcionalidad");
  }
  styleSheet(mainSheet);

  const utilitySheet = workbook.addWorksheet("Utilidad por funcionalidad");
  utilitySheet.addRow(["Funcionalidad", "Valoraciones positivas", "Total de valoraciones", "Porcentaje positivo"]);
  for (const feature of FEATURES) {
    const item = summary.feedback[feature];
    const percentage = indicators.perceivedUtilityByFeature[feature].percentage;
    const row = utilitySheet.addRow([FEATURE_LABELS[feature], item.positive, item.total, percentCell(percentage)]);
    if (percentage !== null) row.getCell(4).numFmt = "0.00%";
  }
  styleSheet(utilitySheet);

  const baseSheet = workbook.addWorksheet("Datos de cálculo");
  baseSheet.addRows([
    ["Dato", "Valor"],
    ["Instalaciones con registro de consentimiento", summary.installationsCount],
    ["Sesiones acumuladas", summary.sessionCount],
    ["Registros de malestar intenso", summary.intenseCheckins],
    ["Derivaciones registradas", summary.intenseRedirects],
    ["Instalaciones que accedieron a Ayuda", summary.resourcesUsers],
    ["Visitas a Ayuda", summary.resourcesVisits],
    ["Visitas con selección de contacto", summary.resourceVisitsWithContact],
    ["Instalaciones recurrentes", summary.returningInstallations],
    ["Fecha de extracción", new Date().toISOString()]
  ]);
  styleSheet(baseSheet);

  const notes = workbook.addWorksheet("Metodología y límites");
  notes.addRows([
    ["Tema", "Descripción"],
    ["Fuente", "Lectura directa de la colección pilot_metrics de Cloud Firestore."],
    ["Población", "Instalaciones que tienen un documento de métricas; la captura requiere consentimiento para estadísticas."],
    ["Personas vs. instalaciones", "Firebase usa UID anónimo por instalación. El indicador de recurrencia es una aproximación por instalación, no identifica personas únicas."],
    ["Derivación", "Se calcula con los contadores actuales de derivación v2. Los contadores históricos anteriores a v8 se excluyen por no ser comparables."],
    ["Objetivo de derivación", "La meta es 100%. El informe muestra el porcentaje real y no lo fuerza a 100%. Si no hay registros, muestra Sin datos."],
    ["Utilidad percibida", "Se presenta por separado para cada funcionalidad: respiración, orientación, identificación emocional y recursos de ayuda."],
    ["Periodo", "Los documentos guardan contadores acumulados y fechas de creación/última actualización, no un evento detallado por sesión. No se puede reconstruir un intervalo arbitrario del piloto con precisión."],
    ["Privacidad", "El archivo no exporta UID, diarios emocionales, emociones, intensidades, teléfonos ni contactos personales."],
    ["Generado", new Date().toISOString()]
  ]);
  styleSheet(notes);

  const outputDir = path.join(projectRoot, "exports");
  fs.mkdirSync(outputDir, { recursive: true });
  const fileName = `VitalCode_Indicadores_Globales_${new Date().toISOString().slice(0, 10)}.xlsx`;
  const outputPath = path.join(outputDir, fileName);
  await workbook.xlsx.writeFile(outputPath);
  process.stdout.write(`Instalaciones leídas: ${summary.installationsCount}\n`);
  process.stdout.write(`Archivo generado: ${outputPath}\n`);
}

main().catch(error => {
  process.stderr.write(`No fue posible generar los indicadores: ${error.message}\n`);
  process.exitCode = 1;
});
