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
    assert response.headers["cache-control"] == "no-store"
