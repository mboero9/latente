/* Keep the language preference consistent between standalone editorial pages and the SPA. */
(() => {
  const lang = location.pathname.startsWith("/pt/") ? "pt"
    : location.pathname.startsWith("/en/") ? "en" : "es";
  try { localStorage.setItem("latente-language", lang); } catch {}
  document.querySelectorAll('.editorial-languages a[lang]').forEach(link => {
    link.addEventListener("click", () => {
      const target = link.getAttribute("lang");
      const next = target === "pt-BR" ? "pt" : target;
      if (next === "es" || next === "en" || next === "pt") {
        try { localStorage.setItem("latente-language", next); } catch {}
      }
    });
  });
})();