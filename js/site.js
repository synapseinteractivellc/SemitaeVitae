/* Site-wide behavior. Included on every page. */
document.querySelectorAll('[data-copyright-year]').forEach((yearElement) => {
  yearElement.textContent = String(new Date().getFullYear());
});
