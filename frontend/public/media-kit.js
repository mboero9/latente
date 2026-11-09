/* Audience figures for the advertising pages. They come only from /audiencia.json,
   which the site owner fills with figures they can back up; nothing is estimated here. */
(function (w, d) {
  "use strict";
  var MAX_AGE_DAYS = 90;
  var DAY = 86400000;
  var ORDER = ["monthly_users", "monthly_pageviews", "argentina_share", "unpaid_share", "instagram_followers", "whatsapp_followers"];
  var PERCENT = {argentina_share: true, unpaid_share: true};
  var SOURCE = {
    monthly_users: "Google Analytics 4", monthly_pageviews: "Google Analytics 4",
    argentina_share: "Google Analytics 4", unpaid_share: "Google Analytics 4",
    instagram_followers: "Instagram", whatsapp_followers: "WhatsApp"
  };
  var TEXT = {
    es: {locale: "es-AR", updated: "Actualizado el", period: "Datos de los últimos {n} días.",
      monthly_users: "Usuarios", monthly_pageviews: "Páginas vistas",
      argentina_share: "Audiencia de Argentina", unpaid_share: "Visitas que no vienen de anuncios pagos",
      instagram_followers: "Seguidores en Instagram", whatsapp_followers: "Seguidores del canal de WhatsApp"},
    en: {locale: "en-US", updated: "Updated on", period: "Figures for the last {n} days.",
      monthly_users: "Users", monthly_pageviews: "Page views",
      argentina_share: "Audience in Argentina", unpaid_share: "Visits not from paid ads",
      instagram_followers: "Instagram followers", whatsapp_followers: "WhatsApp channel followers"},
    pt: {locale: "pt-BR", updated: "Atualizado em", period: "Dados dos últimos {n} dias.",
      monthly_users: "Usuários", monthly_pageviews: "Páginas vistas",
      argentina_share: "Audiência na Argentina", unpaid_share: "Visitas que não vêm de anúncios pagos",
      instagram_followers: "Seguidores no Instagram", whatsapp_followers: "Seguidores do canal no WhatsApp"}
  };

  function parseDay(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    var time = Date.parse(value + "T00:00:00Z");
    if (!isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value) return null;
    return time;
  }

  /* Returns the figures safe to publish, or null. An undated, future-dated or
     stale file publishes nothing, so a forgotten update cannot become a claim. */
  function metrics(data, now) {
    if (!data || typeof data !== "object" || !data.metrics || typeof data.metrics !== "object") return null;
    var updated = parseDay(data.updated);
    var today = now === undefined ? Date.now() : now;
    if (updated === null || updated > today + DAY || today - updated > MAX_AGE_DAYS * DAY) return null;
    var period = data.period_days;
    if (typeof period !== "number" || period % 1 !== 0 || period < 1 || period > 366) return null;
    var list = [];
    ORDER.forEach(function (id) {
      var value = data.metrics[id];
      if (typeof value !== "number" || !isFinite(value) || value < 0) return;
      if (PERCENT[id] ? value > 100 : value % 1 !== 0) return;
      list.push({id: id, value: value, percent: !!PERCENT[id], source: SOURCE[id]});
    });
    return list.length ? {updated: data.updated, period: period, items: list} : null;
  }

  function language() {
    var lang = (d.documentElement.getAttribute("lang") || "es").slice(0, 2).toLowerCase();
    return Object.prototype.hasOwnProperty.call(TEXT, lang) ? lang : "es";
  }

  function element(tag, className, text) {
    var node = d.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function render(root, kit, lang) {
    var t = TEXT[lang];
    var numbers = new Intl.NumberFormat(t.locale, {maximumFractionDigits: 0});
    var percents = new Intl.NumberFormat(t.locale, {style: "percent", maximumFractionDigits: 1});
    var date = new Intl.DateTimeFormat(t.locale, {dateStyle: "long", timeZone: "UTC"});
    var list = element("dl", "media-kit-stats");
    kit.items.forEach(function (item) {
      var box = element("div", "media-kit-stat");
      box.appendChild(element("dt", "", t[item.id]));
      box.appendChild(element("dd", "", item.percent ? percents.format(item.value / 100) : numbers.format(item.value)));
      box.appendChild(element("dd", "media-kit-source", item.source));
      list.appendChild(box);
    });
    var note = element("p", "media-kit-updated",
      t.updated + " " + date.format(new Date(kit.updated + "T00:00:00Z")) + ". " + t.period.replace("{n}", String(kit.period)));
    root.replaceChildren(list, note);
    root.hidden = false;
    var fallback = d.querySelector("[data-media-kit-fallback]");
    if (fallback) fallback.hidden = true;
  }

  w.LatenteMediaKit = Object.freeze({metrics: metrics});

  var root = d.querySelector && d.querySelector("[data-media-kit]");
  if (!root || typeof w.fetch !== "function") return;
  w.fetch("/audiencia.json", {cache: "no-cache"})
    .then(function (response) { return response.ok ? response.json() : null; })
    .then(function (data) {
      var kit = metrics(data);
      if (kit) render(root, kit, language());
    })
    .catch(function () { /* Without figures the page keeps its mail fallback. */ });
})(window, document);
