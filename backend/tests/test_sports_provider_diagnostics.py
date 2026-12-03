import httpx
import pytest
from app.sports_sources import extract, SourceUnavailable


@pytest.mark.parametrize("body,code", [
    ({"errors": {"requests": "private upstream text"}}, "quota"),
    ({"errors": {"plan": "private upstream text"}}, "subscription"),
    ({"errors": {"season": "private upstream text"}}, "parameters"),
    ({"response": [], "paging": {"total": 2}}, "pagination"),
])
def test_diagnostic_is_a_safe_category(monkeypatch, body, code):
    monkeypatch.setenv("NBA_API_KEY", "test-only-key")
    transport = httpx.MockTransport(lambda req: httpx.Response(200, json=body))
    with pytest.raises(SourceUnavailable) as error:
        extract("nba", "games", {}, transport=transport)
    assert error.value.code == code
    assert "private upstream text" not in str(error.value)


def test_http_denial_is_distinct_from_no_games(monkeypatch):
    monkeypatch.setenv("NBA_API_KEY", "test-only-key")
    transport = httpx.MockTransport(lambda req: httpx.Response(403))
    with pytest.raises(SourceUnavailable) as error:
        extract("nba", "games", {}, transport=transport)
    assert error.value.code == "http_403"
