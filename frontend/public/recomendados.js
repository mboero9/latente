/* Affiliate product picks for /recomendados.html, read from /recomendados.json.
   Only Mercado Libre links are shown, always marked as sponsored. */
(function (w, d) {
  "use strict";
  var MAX_ITEMS = 60;

  function allowedHost(host) {
    host = host.toLowerCase();
    return host === "mercadolibre.com" || /\.mercadolibre\.com$/.test(host) ||
      host === "mercadolibre.com.ar" || /\.mercadolibre\.com\.ar$/.test(host) ||
      host === "meli.la";
  }

  function text(value, min, max) {
    if (typeof value !== "string") return null;
    value = value.trim().replace(/\s+/g, " ");
    return value.length >= min && value.length <= max ? value : null;
  }

  /* Returns the products safe to publish, dropping any entry that is incomplete
     or points outside Mercado Libre. */
  function items(data) {
    if (!data || typeof data !== "object" || !Array.isArray(data.items)) return [];
    var list = [];
    data.items.slice(0, MAX_ITEMS).forEach(function (item) {
      if (!item || typeof item !== "object" || typeof item.url !== "string") return;
      var url;
      try { url = new URL(item.url.trim()); } catch (_) { return; }
      if (url.protocol !== "https:" || url.username || url.password || !allowedHost(url.hostname)) return;
      var title = text(item.title, 3, 120);
      if (!title) return;
      list.push({
        title: title,
        category: text(item.category, 2, 40),
        note: text(item.note, 3, 240),
        url: url.href
      });
    });
    return list;
  }

  function element(tag, className, value) {
    var node = d.createElement(tag);
    if (className) node.className = className;
    if (value) node.textContent = value;
    return node;
  }

  function render(root, list) {
    var grid = element("ul", "reco-grid");
    list.forEach(function (item) {
      var card = element("li", "reco-card");
      if (item.category) card.appendChild(element("span", "reco-category", item.category));
      card.appendChild(element("h2", "", item.title));
      if (item.note) card.appendChild(element("p", "", item.note));
      var link = element("a", "reco-link", "Ver en Mercado Libre");
      link.href = item.url;
      link.target = "_blank";
      link.rel = "sponsored noopener noreferrer";
      card.appendChild(link);
      grid.appendChild(card);
    });
    root.replaceChildren(grid);
    root.hidden = false;
    var empty = d.querySelector("[data-recomendados-vacio]");
    if (empty) empty.hidden = true;
  }

  w.LatenteRecomendados = Object.freeze({items: items});

  var root = d.querySelector && d.querySelector("[data-recomendados]");
  if (!root || typeof w.fetch !== "function") return;
  w.fetch("/recomendados.json", {cache: "no-cache"})
    .then(function (response) { return response.ok ? response.json() : null; })
    .then(function (data) {
      var list = items(data);
      if (list.length) render(root, list);
    })
    .catch(function () { /* The page keeps its "en preparación" message. */ });
})(window, document);
