import { useRef, useState } from "preact/hooks";
import "./subscription.css";

const SPORTS = [
  ["futbol","⚽ Fútbol"],["nba","🏀 NBA"],["f1","🏎️ Fórmula 1"],
  ["rugby","🏉 Rugby"],["tennis","🎾 Tenis"],["nfl","🏈 NFL"],
  ["nhl","🏒 NHL"],["mlb","⚾ MLB"],["motogp","🏍️ MotoGP"],
  ["hockey","🏑 Hockey"],["mma","🥊 MMA / UFC"],["basketball","🏀 Básquet"],
  ["boxing","🥊 Boxeo"],["golf","⛳ Golf"],["poker","♠ Póker"],
  ["wnba","🏀 WNBA"],["volleyball","🏐 Vóley"],
  ["handball","🤾 Handball"],["cricket","🏏 Cricket"],["badminton","🏸 Bádminton"]
] as const;

type SendState = "idle" | "sending" | "saved" | "error";

export function SubscriptionButton() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [sendState, setSendState] = useState<SendState>("idle");
  const [message, setMessage] = useState("");

  const open = () => {
    setSendState("idle");
    setMessage("");
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  async function submit(event: Event) {
    event.preventDefault();
    if (sendState === "sending") return;
    const form = event.currentTarget as HTMLFormElement;
    const values = new FormData(form);
    const sports = values.getAll("sports").map(value => String(value));
    const news = values.get("send_news") === "on";
    const results = values.get("send_results") === "on";
    if (!news && !results) {
      setSendState("error");
      setMessage("Elegí noticias, resultados o ambas opciones.");
      return;
    }
    setSendState("sending");
    setMessage("");
    const payload = {
      first_name: String(values.get("first_name") || "").trim(),
      last_name: String(values.get("last_name") || "").trim(),
      email: String(values.get("email") || "").trim(),
      sports: sports.length ? sports : ["all"],
      send_news: news,
      send_results: results,
      frequency: String(values.get("frequency") || "daily"),
      country: String(values.get("country") || "").trim() || null,
      favorite_team: String(values.get("favorite_team") || "").trim() || null,
      consent: values.get("consent") === "on",
      website: String(values.get("website") || "")
    };
    try {
      const response = await fetch("/api/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error("submit failed");
      setSendState("saved");
      form.reset();
    } catch {
      setSendState("error");
      setMessage("No pudimos registrar tu solicitud. Revisá los datos e intentá nuevamente.");
    }
  }

  return <>
    <button type="button" class="subscribe-cta" onClick={open}
      aria-haspopup="dialog" aria-label="Suscribite a las noticias y resultados de Latente">
      <span class="subscribe-cta-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>
          <path d="M19 2c1.6.8 2.7 2 3.1 3.7M5 2C3.4 2.8 2.3 4 1.9 5.7"/>
        </svg>
      </span>
      <span class="subscribe-cta-label"><strong>Suscribite</strong>
        <small>Noticias y resultados</small>
      </span>
      <span class="subscribe-cta-chevron" aria-hidden="true">›</span>
    </button>

    <dialog ref={dialog} class="subscribe-dialog" aria-labelledby="subscribe-title"
      onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <div class="subscribe-dialog-content">
        <button class="subscribe-close" type="button" onClick={close}
          aria-label="Cerrar formulario">×</button>
        <div class="subscribe-intro">
          <img src="/images/brand/latente-logo-420.webp" width="150" height="50"
            alt="Latente" decoding="async"/>
          <span class="subscribe-intro-tag">NOTICIAS · RESULTADOS · DEPORTES</span>
          <h2 id="subscribe-title">Viví el deporte con Latente</h2>
          <p>Suscribite para recibir información deportiva según tus preferencias.</p>
        </div>
        {sendState === "saved" ? <div class="subscribe-success" role="status">
          <span aria-hidden="true">✓</span>
          <h3>¡Solicitud registrada!</h3>
          <p>Solicitud guardada. Los envíos se programan en horario argentino:
            una vez por día a las 08:00, cada 12 horas a las 08:00 y 20:00,
            o los lunes a las 08:00 para el resumen semanal.
            La primera entrega será en el próximo horario correspondiente,
            siempre que haya información verificada.</p>
          <button type="button" class="subscribe-submit" onClick={close}>Cerrar</button>
        </div> : <form class="subscribe-form" onSubmit={submit}>
          <div class="subscribe-field-grid">
            <label>Nombre <span aria-hidden="true">*</span>
              <input name="first_name" type="text" autoComplete="given-name"
                placeholder="Tu nombre" minLength={2} maxLength={80} required/>
            </label>
            <label>Apellido <span aria-hidden="true">*</span>
              <input name="last_name" type="text" autoComplete="family-name"
                placeholder="Tu apellido" minLength={2} maxLength={80} required/>
            </label>
          </div>
          <label>Email <span aria-hidden="true">*</span>
            <input name="email" type="email" autoComplete="email" inputMode="email"
              placeholder="nombre@correo.com" maxLength={254} required/>
          </label>
          <fieldset>
            <legend>¿Qué querés recibir?</legend>
            <div class="subscribe-options">
              <label><input name="send_news" type="checkbox" defaultChecked/> Noticias</label>
              <label><input name="send_results" type="checkbox" defaultChecked/> Resultados</label>
            </div>
          </fieldset>
          <fieldset class="subscribe-sports">
            <legend>Deportes de interés <span>(opcional)</span></legend>
            <div class="subscribe-sport-list" onChange={event => {
              const input=event.target as HTMLInputElement;
              if(input.name!=="sports"||!input.checked) return;
              const checks=event.currentTarget.querySelectorAll<HTMLInputElement>('input[name="sports"]');
              checks.forEach(other => {
                if(input.value==="all" && other!==input) other.checked=false;
                else if(input.value!=="all"&&other.value==="all") other.checked=false;
              });
            }}>
              <label><input type="checkbox" name="sports" value="all" defaultChecked/>
                Todos los deportes</label>
              {SPORTS.map(([slug,name])=>
                <label key={slug}><input type="checkbox" name="sports" value={slug}/>{name}</label>
              )}
            </div>
          </fieldset>
          <div class="subscribe-field-grid">
            <label>Frecuencia <span class="subscribe-optional">Opcional</span>
              <select name="frequency" defaultValue="daily">
                <option value="daily">Una vez por día</option>
                <option value="twice_daily">Cada 12 horas</option>
                <option value="weekly">Resumen semanal</option>
              </select>
            </label>
            <label>País <span class="subscribe-optional">Opcional</span>
              <input name="country" type="text" autoComplete="country-name"
                placeholder="Argentina" maxLength={80}/>
            </label>
          </div>
          <label>Equipo favorito <span class="subscribe-optional">Opcional</span>
            <input name="favorite_team" type="text" placeholder="Ej.: River Plate"
              maxLength={100}/>
          </label>
          <div class="subscribe-honeypot" aria-hidden="true">
            <label>No completar <input tabIndex={-1} autoComplete="off" name="website"/></label>
          </div>
          <label class="subscribe-consent">
            <input type="checkbox" name="consent" required/>
            <span>Autorizo a Latente a guardar mis datos y contactarme con novedades
              deportivas. Leí la <a href="/privacidad.html" target="_blank" rel="noopener noreferrer">
              política de privacidad</a>. Puedo pedir la baja por email.</span>
          </label>
          {sendState === "error" && <p role="alert" class="subscribe-error">{message}</p>}
          <button type="submit" class="subscribe-submit" disabled={sendState === "sending"}>
            {sendState === "sending" ? "Registrando…" : "Enviar solicitud"}
          </button>
          <p class="subscribe-disclaimer">* Campos obligatorios. Tus datos no se publican.
            Las noticias y los resultados se envían según disponibilidad verificada.
            Si el correo ya estaba registrado, se mantienen sus preferencias anteriores.</p>
        </form>}
      </div>
    </dialog>
  </>;
}
