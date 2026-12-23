from datetime import datetime, timedelta, timezone
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient

from app import clima
from app.main import app

PUBLICO = Path(__file__).resolve().parents[2] / "frontend/public/images/clima"
AHORA = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)


def respuesta(grados=27.4, codigo="partlycloudy_day", estado=200, **cabeceras):
    punto = lambda h, g: {"time": (AHORA + timedelta(hours=h)).strftime("%Y-%m-%dT%H:%M:%SZ"), "data": {
        "instant": {"details": {"air_temperature": g}}, "next_1_hours": {"summary": {"symbol_code": codigo}}}}
    return httpx.Response(estado, json={"properties": {"timeseries": [punto(-1, 1.0), punto(0, grados), punto(1, 2.0)]}},
                          headers=cabeceras, request=httpx.Request("GET", clima.URL))


@pytest.fixture
def met(monkeypatch):
    pedidos, cola = [], []
    clima._datos.clear()
    def get(url, **k):
        pedidos.append(k)
        r = cola.pop(0) if cola else respuesta()
        if isinstance(r, Exception):
            raise r
        return r
    monkeypatch.setattr(clima.httpx, "get", get)
    yield pedidos, cola
    clima._datos.clear()


def test_clima_por_zona_idioma_y_unidad(met):
    pedidos, cola = met
    c = TestClient(app)
    r = c.get("/api/clima", params={"zona": "America/Buenos_Aires", "idioma": "es"})
    assert r.status_code == 200 and "s-maxage=300" in r.headers["cache-control"]
    assert r.json()["data"] == {"ciudad": "Buenos Aires", "temperatura": 27, "unidad": "°C", "condicion": "Algo nublado", "icono": "algo-nublado"}
    assert r.json()["meta"]["fuente"] == "MET Norway"
    assert "latente.ar" in pedidos[0]["headers"]["User-Agent"]
    assert all(len(v.split(".")[1]) <= 4 for v in pedidos[0]["params"].values())
    # La misma ciudad sale de memoria; una zona desconocida usa la ciudad del idioma.
    assert c.get("/api/clima", params={"zona": "Asia/Tokyo"}).json()["data"]["ciudad"] == "Buenos Aires" and len(pedidos) == 1
    cola.append(respuesta(0.0, "clearsky_night"))
    d = c.get("/api/clima", params={"zona": "Asia/Tokyo", "idioma": "en"}).json()["data"]
    assert (d["ciudad"], d["temperatura"], d["unidad"], d["condicion"], d["icono"]) == ("New York", 32, "°F", "Clear", "despejado-noche")


def test_clima_respeta_vencimiento_y_usa_el_ultimo_dato(met):
    pedidos, cola = met
    zona = "Europe/Madrid"
    vence = AHORA + timedelta(minutes=50)
    cola.append(respuesta(8.0, "rain", expires=vence.strftime("%a, %d %b %Y %H:%M:%S GMT"), **{"last-modified": "Wed, 23 Dec 2026 12:00:00 GMT"}))
    assert clima.leer(zona, AHORA)["icono"] == "lluvia"
    clima.leer(zona, AHORA + timedelta(minutes=49))
    assert len(pedidos) == 1
    cola.append(httpx.Response(304, request=httpx.Request("GET", clima.URL)))
    assert clima.leer(zona, AHORA + timedelta(minutes=51))["celsius"] == 8.0
    assert pedidos[1]["headers"]["If-Modified-Since"] == "Wed, 23 Dec 2026 12:00:00 GMT"
    cola.append(httpx.ConnectTimeout("sin respuesta"))
    assert clima.leer(zona, AHORA + timedelta(minutes=80)) is not None and len(pedidos) == 3
    clima.leer(zona, AHORA + timedelta(minutes=81))
    assert len(pedidos) == 3


def test_clima_sin_datos_responde_503(met):
    met[1].append(respuesta(estado=403))
    assert TestClient(app).get("/api/clima", params={"zona": "America/Lima"}).status_code == 503


def test_cada_condicion_tiene_icono_y_texto():
    for codigo, icono in {"clearsky_day": "despejado", "fair_night": "despejado", "partlycloudy_day": "algo-nublado", "cloudy": "nublado", "fog": "niebla",
                          "heavyrainshowersandthunder_day": "tormenta", "lightrainshowers_day": "lluvia", "sleet": "nieve", "lightsnow": "nieve"}.items():
        assert clima.condicion(codigo) == icono and len(clima.CONDICIONES[icono]) == 3
    for icono in [*clima.CONDICIONES, "despejado-noche", "algo-nublado-noche"]:
        assert (PUBLICO / f"{icono}.svg").exists()
    assert set(clima.POR_IDIOMA.values()) <= set(clima.CIUDADES) and set(clima.ALIAS.values()) <= set(clima.CIUDADES)
