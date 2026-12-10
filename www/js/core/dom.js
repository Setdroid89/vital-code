export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const prefersReducedMotion = window.matchMedia
  ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
  : false;

export function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

export function imageMarkup(src, alt, className) {
  if (!src) return "";
  return `<img class="${escapeHTML(className || "")}" src="${escapeHTML(src)}" alt="${escapeHTML(alt || "")}" onerror="this.remove()">`;
}
