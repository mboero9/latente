import { useEffect, useState } from "preact/hooks";

/** Curated official TV directory shared with the /partidos-hoy/ guide.
 * Free channel access does NOT mean a fixture is broadcast there.
 */
export type FreeTvChannel = {
  name: string;
  kind: string;
  url: string;
  note: string;
};
type FreeTvCountry = { code: string; flag: string; name: string; channels: FreeTvChannel[] };
let directoryPromise: Promise<FreeTvCountry[]> | undefined;

function fetchDirectory(): Promise<FreeTvCountry[]> {
  if (!directoryPromise) {
    directoryPromise = fetch("/partidos-hoy/free-tv-data.json", {
      headers: { Accept: "application/json" },
    }).then(async (response) => {
      if (!response.ok) throw new Error("TV directory unavailable");
      const payload = await response.json() as { countries?: FreeTvCountry[] };
      if (!Array.isArray(payload.countries)) throw new Error("Invalid TV directory");
      return payload.countries;
    }).catch(() => [] as FreeTvCountry[]);
  }
  return directoryPromise;
}

export function useFreeTvChannels(country: string): FreeTvChannel[] {
  const [directory, setDirectory] = useState<FreeTvCountry[]>([]);
  useEffect(() => {
    let active = true;
    void fetchDirectory().then((countries) => {
      if (active) setDirectory(countries);
    });
    return () => { active = false; };
  }, []);
  return directory.find((entry) => entry.code === country)?.channels || [];
}
