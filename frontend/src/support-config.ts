/** Public monetization settings read from /monetizacion.json, owned by the site owner. */
const CAFECITO_ORIGIN = "https://cafecito.app/";
const USERNAME = /^[A-Za-z0-9_.-]{2,40}$/;

/** Returns the owner's Cafecito page, or null when it is unset or not a plain username. */
export function cafecitoUrl(config: unknown): string | null {
  if (!config || typeof config !== "object") return null;
  const raw = (config as {cafecito_user?: unknown}).cafecito_user;
  if (typeof raw !== "string") return null;
  let user = raw.trim();
  // Accept a pasted profile link as well as the bare username.
  if (user.toLowerCase().startsWith(CAFECITO_ORIGIN)) user = user.slice(CAFECITO_ORIGIN.length).replace(/\/+$/, "");
  return USERNAME.test(user) && !/^\.+$/.test(user) ? CAFECITO_ORIGIN + user : null;
}
