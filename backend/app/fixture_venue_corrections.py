"""Source-backed metadata corrections; never change scores or stored fixtures."""

from datetime import datetime, timezone


_COLON_FIRST_LEG = datetime(2026, 12, 13, 23, tzinfo=timezone.utc)
_COLON_VENUE_SOURCE = (
    "https://deportv.gob.ar/futbol/"
    "deportivo-madryn-colon-suenan-ascenso-antecedentes-temporada-nid:19604"
)


def verified_venue_fields(fixture):
    """Correct only the confirmed first leg while the provider sends Abel Sastre."""
    if (
        fixture.id != 1654481
        or fixture.source != "api"
        or fixture.league_id != 129
        or fixture.season != 2026
        or fixture.home_id != 448
        or fixture.away_id != 1929
        or (fixture.round or "").strip().casefold() != "final"
        or (fixture.venue or "").strip().casefold() != "estadio abel sastre"
    ):
        return {}
    kickoff = fixture.kickoff
    if kickoff is None:
        return {}
    if kickoff.tzinfo is None:
        kickoff = kickoff.replace(tzinfo=timezone.utc)
    if kickoff != _COLON_FIRST_LEG:
        return {}
    return {
        "venue": "Estadio Brigadier General Estanislao López",
        "venue_source": _COLON_VENUE_SOURCE,
    }
