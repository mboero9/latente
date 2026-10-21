"""Exercise the disposable Railway Compose stack, never production."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from urllib.error import HTTPError
from urllib.request import Request, urlopen

BASE = "http://127.0.0.1:8088"
AGENTS = ("Mozilla/5.0 (availability-test)", "AdsBot-Google", "Googlebot")


def get(path, agent=AGENTS[0]):
    request = Request(BASE + path, headers={"User-Agent": agent})
    try:
        response = urlopen(request, timeout=40)
    except HTTPError as error:
        response = error
    with response:
        return response.status, response.headers, response.read()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--api-unavailable", action="store_true")
    args = parser.parse_args()
    for path in ("/", "/?gclid=diagnostic", "/publicidad.html", "/robots.txt", "/ads.txt"):
        samples = [get(path, agent) for agent in AGENTS]
        assert all(row[0] == 200 for row in samples), (path, [r[0] for r in samples])
        assert len({row[2] for row in samples}) == 1, path
    for agent in AGENTS:
        code, headers, body = get("/api/health", agent)
        if args.api_unavailable:
            # Docker may refuse immediately or time out after the IP stops.
            assert code in (502, 504), (agent, code)  # Never fake health.
        else:
            assert code == 200 and json.loads(body) == {"status": "ok"}
            assert headers["Cache-Control"] == "no-store"
    if not args.api_unavailable:
        # Local galleries must not consume the HTML throttle's burst of 60.
        path = "/images/clubs/velez-sarsfield.webp"
        with ThreadPoolExecutor(max_workers=4) as pool:
            codes = list(pool.map(lambda _: get(path)[0], range(90)))
        assert set(codes) == {200}, codes
        for path in ("/images/missing.webp", "/images/.env", "/images/test.sql"):
            assert get(path)[0] == 404, path
        # Country is a visitor hint: it must not leak through shared caches.
        for country in ("AR", "BR"):
            request = Request(BASE + "/api/visitor/country", headers={"CF-IPCountry": country})
            with urlopen(request, timeout=10) as response:
                assert response.headers["Cache-Control"] == "no-store"
                assert json.load(response)["data"]["country"] == country
    print("HTTP parity, readiness and asset checks passed")


if __name__ == "__main__":
    main()
