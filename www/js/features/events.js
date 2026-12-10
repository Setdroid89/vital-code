import { $, $$ } from "../core/dom.js";

/** Eventos compartidos entre pantallas: enlaces de ayuda, feedback y accesos sugeridos. */
export function bindGlobalEvents(app) {
  $("#globalHelpBtn")?.addEventListener("click", () => app.showPage("resources"));
  $("#globalCallBtn")?.addEventListener("click", () => app.showPage("quick-calls"));

  document.addEventListener("click", event => {
    const target = event.target;
    const dynamicPage = target.closest?.("[data-dynamic-page]");
    if (dynamicPage) { app.showPage(dynamicPage.dataset.dynamicPage); return; }

    const deleteContact = target.closest?.("button[data-delete-contact]");
    if (deleteContact) { app.contacts.deleteContact(deleteContact.dataset.deleteContact); return; }

    const resourceContact = target.closest?.("[data-resource-contact]");
    if (resourceContact) app.metrics.trackResourceContact();

    const feedback = target.closest?.("button[data-feedback]");
    if (feedback) {
      app.metrics.recordUtilityFeedback(feedback.dataset.feedback, feedback.dataset.value, feedback);
      return;
    }

    const suggested = target.closest?.("[data-open-suggested-tool]");
    if (suggested) {
      const toolId = suggested.dataset.openSuggestedTool;
      app.showPage("orientation");
      document.querySelector(`[data-tool-toggle="${CSS.escape(toolId)}"]`)?.click();
      return;
    }

    if (target.closest?.("[data-open-all-tools]")) { app.showPage("orientation"); return; }

    if (target.closest?.("[data-open-breathing]")) app.showPage("breathing");
  });
}
