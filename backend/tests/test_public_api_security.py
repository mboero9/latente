"""The API remains closed to developer tooling even without the edge proxy."""
import pytest
from fastapi.testclient import TestClient
from app.main import app


@pytest.mark.parametrize("path", [
    "/api/docs", "/api/docs/", "/api/docs/oauth2-redirect",
    "/api/openapi.json", "/api/openapi.json/", "/docs", "/redoc",
    "/openapi.json", "/api/DOCS/",
])
def test_documentation_is_not_exposed_or_redirected(path):
    with TestClient(app, follow_redirects=False) as client:
        response = client.get(path)
    assert response.status_code == 404
    assert "location" not in response.headers
    assert response.json() == {"detail": "Not Found"}
    assert response.headers["cache-control"] == "no-store"
    assert response.headers["x-content-type-options"] == "nosniff"


def test_public_health_and_sports_survive_disabled_documentation():
    with TestClient(app) as client:
        assert client.get("/api/health").json() == {"status": "ok"}
        response = client.get("/api/leagues")
    assert response.status_code == 200
    assert response.json()["data"]
    assert response.headers["cache-control"] == "public, max-age=0, s-maxage=300"


def test_only_safe_public_api_routes_are_shared_cached():
    # Avoid cross-visitor leaks: country detection and error responses are not cached.
    with TestClient(app) as client:
        for route, seconds in [
            ("/api/leagues", 300),
            ("/api/status", 30),
            ("/api/fixtures?date=2026-11-01&limit=35", 5),
            ("/api/fixtures/focus", 5),
        ]:
            response = client.get(route)
            assert response.status_code == 200
            assert response.headers["cache-control"] == (
                f"public, max-age=0, s-maxage={seconds}"
            )
        assert client.get("/api/visitor/country").headers["cache-control"] == "no-store"
        assert client.get("/api/health").headers["cache-control"] == "no-store"
        assert client.get("/api/fixtures?date=wrong").headers["cache-control"] == "no-store"
