/* Idioma, tema y botones de compartir de las páginas de noticias. Todo se lee sin JavaScript. */
(function (w, d) {
  "use strict";
  var guardar = function (k, v) { try { w.localStorage.setItem(k, v); } catch (_) { /* navegación privada */ } };
  var idioma = d.querySelector(".idioma"), tema = d.querySelector(".tema"), caja = d.querySelector(".compartir");
  // La aplicación y las noticias comparten la preferencia de idioma.
  if (idioma) {
    guardar("latente-language", idioma.value);
    idioma.addEventListener("change", function () {
      guardar("latente-language", idioma.value);
      w.location.href = idioma.options[idioma.selectedIndex].getAttribute("data-ruta");
    });
  }
  // Si una foto externa no carga, queda la ilustración propia de la nota.
  var respaldar = function (img) {
    var propia = img.getAttribute("data-respaldo"); if (!propia) return;
    img.removeAttribute("data-respaldo"); img.removeAttribute("srcset"); img.removeAttribute("sizes");
    img.alt = img.getAttribute("data-alt") || ""; img.width = 1280; img.height = 720; img.src = propia;
    img.parentNode.classList.add("con-respaldo");
  };
  // Si un logo de deporte no carga, queda el emoji.
  var sinLogo = function (img) { if (img.parentNode && img.parentNode.classList.contains("logo")) img.parentNode.classList.add("sin-logo"); };
  d.addEventListener("error", function (e) { if (e.target && e.target.tagName === "IMG") { respaldar(e.target); sinLogo(e.target); } }, true);
  d.querySelectorAll(".logo img").forEach(function (img) { if (img.complete && img.currentSrc && !img.naturalWidth) sinLogo(img); });
  d.querySelectorAll("img[data-respaldo]").forEach(function (img) { if (img.complete && img.currentSrc && !img.naturalWidth) respaldar(img); });
  // Same isolated 300×250 banner as the homepage. Never reserve an empty slot.
  var aviso = d.querySelector(".aviso-cuadrado");
  if (aviso && w.location.origin === "https://latente.ar") {
    var origen = "https://nginx-production-c1c2.up.railway.app";
    var marco = d.createElement("iframe");
    marco.title = aviso.getAttribute("aria-label");
    marco.width = "300"; marco.height = "250";
    marco.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox");
    marco.referrerPolicy = "strict-origin-when-cross-origin";
    var mostrar = function (e) {
      if (e.origin !== origen || e.source !== marco.contentWindow || !e.data ||
          e.data.source !== "latente-adsterra-banner" || e.data.status !== "markup-present") return;
      aviso.hidden = false;
      w.clearTimeout(espera);
      w.removeEventListener("message", mostrar);
    };
    var espera = w.setTimeout(function () {
      w.removeEventListener("message", mostrar);
      aviso.remove();
    }, 8000);
    w.addEventListener("message", mostrar);
    marco.src = origen + "/ads/adsterra-300x250.html";
    aviso.appendChild(marco);
  }
  // Leaderboard horizontal: se utiliza el formato nativo de 728×90 y no se solicita en móvil.
  var superior = d.querySelector(".aviso-horizontal");
  if (superior && w.location.origin === "https://latente.ar" && w.matchMedia) {
    var pantalla = w.matchMedia("(min-width: 752px)");
    var cargarSuperior = function () {
      if (!pantalla.matches || superior.querySelector("iframe")) return;
      var origenSuperior = "https://nginx-production-c1c2.up.railway.app";
      var marcoSuperior = d.createElement("iframe");
      marcoSuperior.title = superior.getAttribute("aria-label");
      marcoSuperior.width = "728"; marcoSuperior.height = "90";
      marcoSuperior.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox");
      marcoSuperior.referrerPolicy = "strict-origin-when-cross-origin";
      var mostrarSuperior = function (e) {
        if (e.origin !== origenSuperior || e.source !== marcoSuperior.contentWindow || !e.data ||
            e.data.source !== "latente-adsterra-header-banner" || e.data.status !== "markup-present") return;
        superior.hidden = false;
        w.clearTimeout(esperaSuperior);
        w.removeEventListener("message", mostrarSuperior);
      };
      var esperaSuperior = w.setTimeout(function () {
        w.removeEventListener("message", mostrarSuperior);
        superior.remove();
      }, 8000);
      w.addEventListener("message", mostrarSuperior);
      marcoSuperior.src = origenSuperior + "/ads/adsterra-728x90.html";
      superior.appendChild(marcoSuperior);
    };
    cargarSuperior();
    if (pantalla.addEventListener) pantalla.addEventListener("change", cargarSuperior);
  }
  // Un pedido por cada espacio de Google AdSense; si la red falla o está bloqueada, la página sigue igual.
  d.querySelectorAll("ins.adsbygoogle").forEach(function () { try { (w.adsbygoogle = w.adsbygoogle || []).push({}); } catch (_) { /* sin anuncio */ } });
  // Si a los ocho segundos Google no mandó un anuncio (sitio en revisión, bloqueador), el lugar vacío se cierra.
  w.setTimeout(function () { d.querySelectorAll(".anuncio").forEach(function (c) { c.classList.toggle("sin-anuncio", c.querySelector("ins").getAttribute("data-ad-status") !== "filled"); }); }, 8000);
  // En el celular, la sección actual queda a la vista dentro del menú desplazable.
  var menu = d.querySelector(".menu"), activa = menu && menu.querySelector(".activa");
  if (activa && menu.scrollWidth > menu.clientWidth) menu.scrollLeft = activa.offsetLeft - menu.offsetLeft - menu.clientWidth + activa.offsetWidth + 16;
  // Fecha de hoy y clima de la ciudad que corresponde a la zona horaria del navegador.
  var fecha = d.querySelector(".edicion time"), clima = d.querySelector(".clima");
  if (fecha) try { fecha.textContent = new Date().toLocaleDateString(fecha.getAttribute("data-formato"), { day: "numeric", month: "long", year: "numeric" }); } catch (_) { /* queda la fecha de la edición */ }
  if (clima && w.fetch) {
    var zona = ""; try { zona = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (_) { /* ciudad del idioma */ }
    w.fetch("/api/clima?idioma=" + clima.getAttribute("data-idioma") + "&zona=" + encodeURIComponent(zona)).then(function (r) { if (!r.ok) throw new Error("sin clima"); return r.json(); }).then(function (r) {
      var c = r.data, img = new Image(28, 28), grados = d.createElement("strong");
      img.src = "/images/clima/" + c.icono + ".svg"; img.alt = c.condicion; img.title = c.condicion;
      grados.textContent = c.temperatura + " " + c.unidad;
      clima.append(c.ciudad, img, grados); clima.hidden = false;
    }).catch(function () { /* sin dato, no se muestra nada */ });
  }
  if (tema) tema.addEventListener("click", function () {
    var nuevo = d.documentElement.dataset.theme === "dark" ? "light" : "dark";
    d.documentElement.dataset.theme = nuevo; guardar("latente-theme", nuevo);
  });
  if (caja && w.LatenteShare) {
    caja.hidden = false;
    caja.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var metodo = b.getAttribute("data-metodo"), titulo = caja.getAttribute("data-titulo");
      Promise.resolve(w.LatenteShare.share({ method: metodo, url: caja.getAttribute("data-ruta"), title: titulo, text: titulo, kind: "noticia" })).then(function () {
        if (metodo === "copy") caja.querySelector("[role=status]").textContent = caja.getAttribute("data-listo");
      }).catch(function () { /* la persona canceló */ });
    });
  }
})(window, document);
