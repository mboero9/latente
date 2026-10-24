import { useEffect, useRef, useState } from "preact/hooks";
import type { Result } from "./types";

const base = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
// Browser can refresh the persisted API every 5 s without consuming API-Football calls.
export const DISPLAY_REFRESH_MS = 5000;
export function useApi<T>(path: string | null, interval = DISPLAY_REFRESH_MS) {
  const [result, setResult] = useState<Result<T> | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const current = useRef(path);
  useEffect(() => {
    current.current = path;
    setResult(null);
    setError("");
    setLoading(Boolean(path));
    if (!path) return;
    let alive = true,
      busy = false;
    const controller = new AbortController();
    const get = async () => {
      if (busy || !alive || document.hidden) return;
      busy = true;
      try {
        // Railway may temporarily wake its API from sleep after nginx has
        // already served the SPA. Retry the *same* request for every visitor
        // (including crawlers), rather than showing a broken destination.
        // Retry only temporary overload (429) or upstream outages (502/503/504).
        // A 429 from our own nginx throttle is not a missing sports result.
        let response: Response | undefined;
        for (let attempt = 0; attempt < 4 && alive; attempt++) {
          response = await fetch(`${base}${path}`, {
            signal: controller.signal,
            headers: { Accept: "application/json" },
          });
          if (![429, 502, 503, 504].includes(response.status) || attempt === 3) break;
          const retryAfter = response.headers.get("Retry-After");
          const retryAfterSeconds = retryAfter === null ? NaN : Number(retryAfter);
          const fallbackMs = response.status === 429
            ? [1200, 2400, 4800][attempt] + Math.floor(Math.random() * 300)
            : [1200, 2000, 3000][attempt];
          const delayMs = Number.isFinite(retryAfterSeconds) && retryAfterSeconds >= 0
            ? Math.min(8000, retryAfterSeconds * 1000)
            : fallbackMs;
          await new Promise<void>(resolve =>
            window.setTimeout(resolve, delayMs));
          if (controller.signal.aborted) return;
        }
        if (!response || !response.ok)
          throw new Error(
            response?.status === 404
              ? "No encontramos esos datos."
              : response?.status === 429
                ? "Hay muchas consultas simultáneas. Reintentá en unos segundos."
                : "No pudimos conectar con los resultados.",
          );
        if (!response.headers.get("content-type")?.includes("application/json"))
          throw new Error("El servicio de resultados todavía no está disponible.");
        const body = (await response.json()) as Result<T>;
        if (!("data" in body) || !body.meta)
          throw new Error("La API no devolvió datos válidos.");
        if (alive) {
          setResult(body);
          setError("");
        }
      } catch (e) {
        if (alive && !(e instanceof DOMException && e.name === "AbortError"))
          setError(e instanceof Error ? e.message : "Error de conexión");
      } finally {
        busy = false;
        if (alive) setLoading(false);
      }
    };
    void get();
    const timer = interval
      ? window.setInterval(() => void get(), interval)
      : undefined;
    const visible = () => {
      if (!document.hidden) void get();
    };
    document.addEventListener("visibilitychange", visible);
    return () => {
      alive = false;
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [path, interval, reload]);
  return {
    result: current.current === path ? result : null,
    loading: current.current !== path || loading,
    error,
    retry: () => setReload((x) => x + 1),
  };
}
