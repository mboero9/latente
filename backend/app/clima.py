"""Clima actual para la cabecera de Latente News.

Los datos son de MET Norway (api.met.no, licencia CC BY 4.0). Sus condiciones piden
identificar el sitio, guardar cada respuesta hasta la hora que indica `Expires`, usar
If-Modified-Since y no mandar más de cuatro decimales. La ciudad sale de la zona horaria
del navegador: no se pide ni se guarda la ubicación de nadie, y MET no recibe su IP.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from threading import Lock
from typing import Literal

import httpx
from fastapi import APIRouter, HTTPException, Query

router = APIRouter()
URL = "https://api.met.no/weatherapi/locationforecast/2.0/compact"
AGENTE = "latente.ar/1.0 https://latente.ar/sobre-latente.html"
MINIMO = timedelta(minutes=20)  # si la respuesta no trae Expires, o ya venció
VIEJO = timedelta(hours=3)  # hasta cuándo sirve el último dato si MET no responde
ESPERA = timedelta(minutes=2)  # pausa después de una falla

CIUDADES: dict[str, tuple[str, float, float]] = {
    "America/Argentina/Buenos_Aires": ("Buenos Aires", -34.6037, -58.3816),
    "America/Argentina/Cordoba": ("Córdoba", -31.4201, -64.1888),
    "America/Argentina/Mendoza": ("Mendoza", -32.8895, -68.8458),
    "America/Argentina/Salta": ("Salta", -24.7821, -65.4232),
    "America/Argentina/Tucuman": ("Tucumán", -26.8083, -65.2176),
    "America/Argentina/Jujuy": ("Jujuy", -24.1858, -65.2995),
    "America/Argentina/San_Juan": ("San Juan", -31.5375, -68.5364),
    "America/Argentina/San_Luis": ("San Luis", -33.2950, -66.3356),
    "America/Argentina/La_Rioja": ("La Rioja", -29.4131, -66.8558),
    "America/Argentina/Catamarca": ("Catamarca", -28.4696, -65.7852),
    "America/Argentina/Rio_Gallegos": ("Río Gallegos", -51.6230, -69.2168),
    "America/Argentina/Ushuaia": ("Ushuaia", -54.8019, -68.3030),
    "Europe/Madrid": ("Madrid", 40.4168, -3.7038),
    "Atlantic/Canary": ("Las Palmas", 28.1235, -15.4363),
    "America/Montevideo": ("Montevideo", -34.9011, -56.1645),
    "America/Santiago": ("Santiago", -33.4489, -70.6693),
    "America/Asuncion": ("Asunción", -25.2637, -57.5759),
    "America/La_Paz": ("La Paz", -16.4897, -68.1193),
    "America/Lima": ("Lima", -12.0464, -77.0428),
    "America/Bogota": ("Bogotá", 4.7110, -74.0721),
    "America/Guayaquil": ("Guayaquil", -2.1894, -79.8891),
    "America/Caracas": ("Caracas", 10.4806, -66.9036),
    "America/Mexico_City": ("Ciudad de México", 19.4326, -99.1332),
    "America/New_York": ("New York", 40.7128, -74.0060),
    "America/Chicago": ("Chicago", 41.8781, -87.6298),
    "America/Denver": ("Denver", 39.7392, -104.9903),
    "America/Phoenix": ("Phoenix", 33.4484, -112.0740),
    "America/Los_Angeles": ("Los Angeles", 34.0522, -118.2437),
    "America/Toronto": ("Toronto", 43.6532, -79.3832),
    "America/Winnipeg": ("Winnipeg", 49.8951, -97.1384),
    "America/Edmonton": ("Edmonton", 53.5461, -113.4938),
    "America/Vancouver": ("Vancouver", 49.2827, -123.1207),
    "America/Halifax": ("Halifax", 44.6488, -63.5752),
    "Europe/London": ("London", 51.5074, -0.1278),
    "America/Sao_Paulo": ("São Paulo", -23.5505, -46.6333),
    "America/Bahia": ("Salvador", -12.9777, -38.5016),
    "America/Fortaleza": ("Fortaleza", -3.7319, -38.5267),
    "America/Recife": ("Recife", -8.0476, -34.8770),
    "America/Manaus": ("Manaus", -3.1190, -60.0217),
    "America/Belem": ("Belém", -1.4558, -48.4902),
    "Europe/Lisbon": ("Lisboa", 38.7223, -9.1393),
    "Atlantic/Madeira": ("Funchal", 32.6669, -16.9241),
}
ALIAS = {
    "America/Buenos_Aires": "America/Argentina/Buenos_Aires",
    "America/Cordoba": "America/Argentina/Cordoba",
    "America/Rosario": "America/Argentina/Cordoba",
    "America/Mendoza": "America/Argentina/Mendoza",
    "America/Jujuy": "America/Argentina/Jujuy",
    "America/Catamarca": "America/Argentina/Catamarca",
    "America/Montreal": "America/Toronto",
}
POR_IDIOMA = {"es": "America/Argentina/Buenos_Aires", "en": "America/New_York", "pt": "America/Sao_Paulo"}
FAHRENHEIT = frozenset({"America/New_York", "America/Chicago", "America/Denver", "America/Phoenix", "America/Los_Angeles"})

# Los códigos de MET se agrupan en pocos íconos (public/images/clima/<icono>.svg).
CONDICIONES = {
    "despejado": ("Despejado", "Clear", "Céu limpo"),
    "algo-nublado": ("Algo nublado", "Partly cloudy", "Parcialmente nublado"),
    "nublado": ("Nublado", "Cloudy", "Nublado"),
    "niebla": ("Niebla", "Fog", "Neblina"),
    "lluvia": ("Lluvia", "Rain", "Chuva"),
    "tormenta": ("Tormenta", "Thunderstorm", "Tempestade"),
    "nieve": ("Nieve", "Snow", "Neve"),
}
IDIOMA = {"es": 0, "en": 1, "pt": 2}

_datos: dict[str, dict] = {}
_seguros = {zona: Lock() for zona in CIUDADES}


def condicion(codigo: str) -> str | None:
    base = codigo.split("_")[0]
    if "thunder" in base:
        return "tormenta"
    if "snow" in base or "sleet" in base:
        return "nieve"
    if "rain" in base:
        return "lluvia"
    return {"clearsky": "despejado", "fair": "despejado", "partlycloudy": "algo-nublado",
            "cloudy": "nublado", "fog": "niebla"}.get(base)


def _hora(texto: str) -> datetime:
    return datetime.fromisoformat(texto.replace("Z", "+00:00"))


def actual(pronostico: dict, ahora: datetime) -> dict | None:
    """Temperatura y condición de la hora en curso, o None si el dato no alcanza."""
    serie = pronostico.get("properties", {}).get("timeseries") or []
    pasadas = [p for p in serie if _hora(p["time"]) <= ahora]
    punto = pasadas[-1] if pasadas else (serie[0] if serie else None)
    if not punto or abs(_hora(punto["time"]) - ahora) > VIEJO:
        return None
    datos = punto["data"]
    temperatura = datos.get("instant", {}).get("details", {}).get("air_temperature")
    resumen = datos.get("next_1_hours") or datos.get("next_6_hours") or {}
    codigo = resumen.get("summary", {}).get("symbol_code", "")
    icono = condicion(codigo)
    if temperatura is None or icono is None:
        return None
    return {"celsius": float(temperatura), "icono": icono, "noche": codigo.endswith("_night")}


def _pedir(zona: str, previo: dict | None, ahora: datetime) -> dict:
    _, lat, lon = CIUDADES[zona]
    cabeceras = {"User-Agent": AGENTE, "Accept": "application/json"}
    if previo and previo.get("modificado"):
        cabeceras["If-Modified-Since"] = previo["modificado"]
    r = httpx.get(URL, params={"lat": f"{lat:.4f}", "lon": f"{lon:.4f}"}, headers=cabeceras, timeout=6.0)
    vence = ahora + MINIMO
    try:
        vence = max(vence, parsedate_to_datetime(r.headers["expires"]))
    except (KeyError, TypeError, ValueError):
        pass
    if r.status_code == 304 and previo:
        return {**previo, "vence": vence, "leido": ahora}
    r.raise_for_status()
    return {"pronostico": r.json(), "modificado": r.headers.get("last-modified"), "vence": vence, "leido": ahora}


def leer(zona: str, ahora: datetime | None = None) -> dict | None:
    ahora = ahora or datetime.now(timezone.utc)
    guardado = _datos.get(zona)
    if not guardado or guardado["vence"] <= ahora:
        with _seguros[zona]:
            guardado = _datos.get(zona)
            if not guardado or guardado["vence"] <= ahora:
                try:
                    _datos[zona] = _pedir(zona, guardado if guardado and guardado.get("pronostico") else None, ahora)
                except (httpx.HTTPError, ValueError):
                    # Sin respuesta: se sigue con el último dato y no se insiste enseguida.
                    _datos[zona] = {**(guardado or {"pronostico": None, "leido": ahora}), "vence": ahora + ESPERA}
                guardado = _datos[zona]
    if not guardado.get("pronostico") or ahora - guardado["leido"] > VIEJO:
        return None
    return actual(guardado["pronostico"], ahora)


@router.get("/api/clima")
def clima(zona: str = Query("", max_length=60), idioma: Literal["es", "en", "pt"] = "es"):
    zona = ALIAS.get(zona, zona)
    if zona not in CIUDADES:
        zona = POR_IDIOMA[idioma]
    dato = leer(zona)
    if not dato:
        raise HTTPException(503, "Clima no disponible")
    grados = dato["celsius"] * 9 / 5 + 32 if zona in FAHRENHEIT else dato["celsius"]
    icono = dato["icono"] + ("-noche" if dato["noche"] and dato["icono"] in ("despejado", "algo-nublado") else "")
    return {"data": {
        "ciudad": CIUDADES[zona][0], "temperatura": int(grados + 0.5) if grados >= 0 else -int(-grados + 0.5),
        "unidad": "°F" if zona in FAHRENHEIT else "°C",
        "condicion": CONDICIONES[dato["icono"]][IDIOMA[idioma]], "icono": icono,
    }, "meta": {"fuente": "MET Norway", "licencia": "CC BY 4.0", "url": "https://api.met.no/"}}
