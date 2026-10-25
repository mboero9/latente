/* Shared by the live app and the public agenda. Sharing always requires a click. */
(function (w, d) {
  "use strict";
  var origin = "https://latente.cfd";
  var sources = {whatsapp: "whatsapp", copy: "compartir", native: "compartir_native"};

  function urlFor(path, method, kind) {
    if (!Object.prototype.hasOwnProperty.call(sources, method)) throw new TypeError("Invalid share method");
    var url = new URL(path || "/", origin);
    if (url.origin !== origin) throw new TypeError("Only Latente URLs can be shared");
    // Do not inherit somebody else's campaign or arbitrary query parameters.
    var language = url.searchParams.get("lang");
    url.search = "";
    if (language === "en" || language === "pt") url.searchParams.set("lang", language);
    url.searchParams.set("utm_source", sources[method]);
    url.searchParams.set("utm_medium", method === "whatsapp" ? "social" : "referral");
    url.searchParams.set("utm_campaign", "compartir_organico");
    url.searchParams.set("utm_content", /^[a-z0-9_-]{1,40}$/i.test(kind || "") ? kind : "pagina");
    return url.href;
  }

  function track(method, kind, url, intent) {
    try {
      var consent = JSON.parse(w.localStorage.getItem("latente-cookie-preferences-v1") || "null");
      if ((consent === "all" || consent === "analytics") && typeof w.gtag === "function") {
        var target = new URL(url);
        w.gtag("event", intent ? "share_intent" : "share", {
          method: method, content_type: kind || "pagina",
          item_id: target.pathname + target.hash, send_to: "G-WGKG57N8FD"
        });
      }
    } catch (_) { /* Analytics must never prevent a share. */ }
  }

  async function copy(text) {
    if (w.navigator.clipboard && typeof w.navigator.clipboard.writeText === "function") {
      try { await w.navigator.clipboard.writeText(text); return; } catch (_) { /* fallback below */ }
    }
    var input = d.createElement("textarea");
    var focused = d.activeElement;
    input.value = text;
    input.readOnly = true;
    input.className = "share-clipboard-fallback";
    d.body.appendChild(input);
    try {
      input.select();
      if (!d.execCommand("copy")) throw new Error("Clipboard unavailable");
    } finally {
      input.remove();
      if (focused && typeof focused.focus === "function") focused.focus();
    }
  }

  async function share(options) {
    var url = urlFor(options.url, options.method, options.kind);
    var text = options.text || options.title || "Latente";
    if (options.method === "whatsapp") {
      // This opens a composer; it does not send a message or confirm delivery.
      w.open("https://wa.me/?text=" + encodeURIComponent(text + "\n" + url), "_blank", "noopener,noreferrer");
      track(options.method, options.kind, url, true);
    } else if (options.method === "native" && typeof w.navigator.share === "function") {
      await w.navigator.share({title: options.title || "Latente", text: text, url: url});
      track(options.method, options.kind, url, false);
    } else if (options.method === "copy") {
      await copy(options.text ? text + "\n" + url : url);
      track(options.method, options.kind, url, false);
    } else {
      throw new Error("Share method unavailable");
    }
    return url;
  }
  w.LatenteShare = Object.freeze({urlFor: urlFor, share: share});
})(window, document);
