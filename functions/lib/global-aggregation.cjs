"use strict";

const FEATURES = ["breathing", "orientation", "feelings", "resources"];
const FEATURE_LABELS = {
  breathing: "Respiración y relajación",
  orientation: "Orientación emocional",
  feelings: "Identificación emocional",
  resources: "Contactos y recursos de ayuda"
};

function int(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.floor(number) : 0;
}

function metricsOf(documentData) {
  return documentData && documentData.metrics && typeof documentData.metrics === "object"
    ? documentData.metrics
    : {};
}

function emptyGlobalSummary() {
  const featureUses = {};
  const feedback = {};
  for (const feature of FEATURES) {
    featureUses[feature] = 0;
    feedback[feature] = { positive: 0, total: 0 };
  }
  return {
    schemaVersion: 2,
    installationsCount: 0,
    returningInstallations: 0,
    sessionCount: 0,
    resourcesUsers: 0,
    resourcesVisits: 0,
    resourceVisitsWithContact: 0,
    contactsSelected: 0,
    intenseCheckins: 0,
    intenseRedirects: 0,
    legacyDerivation: { checkins: 0, redirects: 0 },
    featureUses,
    feedback
  };
}

function addMetrics(summary, metrics) {
  summary.sessionCount += int(metrics.sessionCount);
  summary.resourcesUsers += metrics.resourcesUser === true ? 1 : 0;
  summary.resourcesVisits += int(metrics.resourcesVisits);
  summary.resourceVisitsWithContact += int(metrics.resourceVisitsWithContact);
  summary.contactsSelected += int(metrics.contactsSelected);
  summary.intenseCheckins += int(metrics.intenseCheckins);
  summary.intenseRedirects += int(metrics.intenseRedirects);
  summary.legacyDerivation.checkins += int(metrics.legacyDerivation && metrics.legacyDerivation.checkins);
  summary.legacyDerivation.redirects += int(metrics.legacyDerivation && metrics.legacyDerivation.redirects);
  if (int(metrics.sessionCount) > 1) summary.returningInstallations += 1;

  for (const feature of FEATURES) {
    summary.featureUses[feature] += int(metrics.featureUses && metrics.featureUses[feature]);
    const feedback = metrics.feedback && metrics.feedback[feature] || {};
    summary.feedback[feature].positive += int(feedback.positive);
    summary.feedback[feature].total += int(feedback.total);
  }
  return summary;
}

function ratio(numerator, denominator) {
  return denominator > 0 ? Number(((numerator / denominator) * 100).toFixed(2)) : null;
}

function indicator(numerator, denominator, targetPercentage = null) {
  const percentage = ratio(numerator, denominator);
  return {
    numerator: int(numerator),
    denominator: int(denominator),
    percentage,
    ...(targetPercentage === null ? {} : {
      targetPercentage,
      targetMet: denominator > 0 && int(numerator) === int(denominator) && percentage === targetPercentage
    })
  };
}

/** Calcula exactamente los cinco indicadores solicitados desde los contadores leídos de Firestore. */
function calculateIndicators(summary) {
  const usefulness = {};
  for (const feature of FEATURES) {
    const item = summary.feedback[feature] || { positive: 0, total: 0 };
    usefulness[feature] = indicator(item.positive, item.total);
  }
  return {
    intenseDistressReferrals: indicator(summary.intenseRedirects, summary.intenseCheckins, 100),
    helpResourceAccess: indicator(summary.resourcesUsers, summary.installationsCount),
    contactsUsed: indicator(summary.resourceVisitsWithContact, summary.resourcesVisits),
    perceivedUtilityByFeature: usefulness,
    returningUsers: indicator(summary.returningInstallations, summary.installationsCount),
    methodology: {
      population: "Instalaciones con documento en pilot_metrics (registro con consentimiento)",
      uniquePeople: false,
      recurrentDefinition: "Más de una sesión registrada en una instalación",
      historicalDerivationsExcluded: true
    }
  };
}

function aggregateDocuments(documents) {
  const summary = emptyGlobalSummary();
  summary.installationsCount = documents.length;
  for (const documentData of documents) addMetrics(summary, metricsOf(documentData));
  summary.indicators = calculateIndicators(summary);
  return summary;
}

module.exports = {
  FEATURES,
  FEATURE_LABELS,
  int,
  metricsOf,
  emptyGlobalSummary,
  addMetrics,
  indicator,
  calculateIndicators,
  aggregateDocuments,
  ratio
};
