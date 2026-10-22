/**
 * Edge frontend for Latente. Railway continues to host Nginx, FastAPI, ingesta
 * and PostgreSQL. All public browser API calls remain same-origin on Workers.
 *
 * No access tokens, API keys or database credentials are held by the Worker.
 */
const DEFAULT_API_ORIGIN = "https://nginx-production-c1c2.up.railway.app";
const SAFE_METHODS = new Set(["GET", "HEAD"]);
const API_HEADERS = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

function replyJSON(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...API_HEADERS, "Content-Type": "application/json; charset=utf-8" },
  });
}

function visitorCountry(request) {
  // request.cf is populated by the receiving Cloudflare edge. Do not trust
  // a visitor-provided CF-IPCountry or X-Forwarded-For header.
  const code = request.cf?.country;
  if (typeof code !== "string" || !/^[A-Z]{2}$/.test(code) || ["XX", "T1"].includes(code))
    return null;
  return code;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) {
      return env.ASSETS.fetch(request);
    }
    if (!SAFE_METHODS.has(request.method)) {
      return replyJSON({ detail: "Method Not Allowed" }, 405);
    }
    if (url.pathname === "/api/docs" || url.pathname === "/api/openapi.json") {
      return replyJSON({ detail: "Not Found" }, 404);
    }
    if (url.pathname === "/api/visitor/country") {
      const country = visitorCountry(request);
      return replyJSON({
        data: { country, source: country ? "cloudflare" : "browser-fallback" },
        meta: { mode: "api", provider: "Cloudflare", updated_at: null, fetched_at: new Date().toISOString() },
      });
    }

    // Only this exact public Railway origin is allowed. Not a general-purpose
    // forward proxy and never a URL supplied by a visitor.
    const origin = env.API_ORIGIN || DEFAULT_API_ORIGIN;
    if (origin !== DEFAULT_API_ORIGIN) {
      return replyJSON({ detail: "API origin not configured" }, 503);
    }
    const upstream = new URL(url.pathname + url.search, origin);
    try {
      // Do not send browser cookies, Authorization or geographic/IP headers.
      const response = await fetch(upstream.toString(), {
        method: request.method,
        headers: { Accept: "application/json" },
        redirect: "manual",
      });
      const contentType = response.headers.get("content-type") || "";
      if (response.status >= 300 && response.status < 400 || !contentType.includes("application/json")) {
        return replyJSON({ detail: "Servicio de resultados no disponible" }, 502);
      }
      const headers = new Headers(API_HEADERS);
      headers.set("Content-Type", contentType);
      return new Response(request.method === "HEAD" ? null : response.body, {
        status: response.status, headers,
      });
    } catch {
      return replyJSON({ detail: "Servicio de resultados temporalmente no disponible" }, 502);
    }
  },
};
