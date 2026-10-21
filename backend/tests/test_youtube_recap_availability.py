"""Keep match-specific alternatives and retain metadata beyond the latest RSS page."""
from datetime import datetime, timedelta, timezone
import pytest

from app.db import session_scope
from app.models import Fixture, League, SportSnapshot, Team
from app.youtube_highlights import Channel, fit, ranked_videos, saved_highlight, sync_bounded
from app.youtube_upload_archive import MAX_UPLOADS, merge_uploads, recent_uploads

NOW = datetime(2026, 10, 20, 23, tzinfo=timezone.utc)
OFFICIAL = Channel("UC"+"a"*22, "Official Cup", frozenset({2}), "organizer")
BROADCAST = Channel("UC"+"b"*22, "Verified TV", frozenset({2}), "broadcaster")


def clip(ident="abcdefghijk", channel=OFFICIAL.channel_id, **extra):
    return {"video_id": ident, "channel_id": channel,
            "title": "Liverpool vs Villarreal | UEFA Champions League Highlights",
            "published_at": NOW-timedelta(hours=1), **extra}


def test_archive_retains_uploads_across_cron_runs_and_feed_failures():
    cid = OFFICIAL.channel_id
    first = recent_uploads(cid, lambda _: [clip()], NOW)
    assert len(first) == 1
    second = recent_uploads(cid, lambda _: [clip("lmnopqrstuv")], NOW+timedelta(minutes=10))
    assert {item["video_id"] for item in second} == {"abcdefghijk", "lmnopqrstuv"}
    def unavailable(_):
        raise TimeoutError()
    retained = recent_uploads(cid, unavailable, NOW+timedelta(minutes=20))
    assert {item["video_id"] for item in retained} == {"abcdefghijk", "lmnopqrstuv"}
    with session_scope() as db:
        row = db.get(SportSnapshot, ("football", "youtube_uploads", cid))
        assert len(row.data) == 2
        assert all(isinstance(item["published_at"], str) for item in row.data)


def test_archive_rejects_wrong_channels_unsafe_ids_and_expired_or_invalid_dates():
    bad = [clip(channel=BROADCAST.channel_id), clip("javascript:"),
           clip(published_at=NOW-timedelta(days=10)),
           clip(published_at=NOW+timedelta(days=1)),
           clip(published_at=NOW.replace(tzinfo=None)),
           clip(published_at="not-a-date")]
    assert merge_uploads(OFFICIAL.channel_id, [], bad, NOW) == []
    assert merge_uploads(OFFICIAL.channel_id, [clip()], [clip(title="Updated recap")], NOW)[0]["title"] == "Updated recap"
    many = [clip(f"{i:011d}", published_at=NOW-timedelta(minutes=i)) for i in range(MAX_UPLOADS+20)]
    assert len(merge_uploads(OFFICIAL.channel_id, [], many, NOW)) == MAX_UPLOADS


def test_empty_archive_does_not_hide_a_real_feed_failure():
    def unavailable(_):
        raise TimeoutError()
    with pytest.raises(TimeoutError):
        recent_uploads(OFFICIAL.channel_id, unavailable, NOW)


def test_ranked_alternatives_are_official_first_unique_and_bounded():
    official = clip()
    television = clip("lmnopqrstuv", BROADCAST.channel_id)
    ranked = ranked_videos([(BROADCAST, television), (OFFICIAL, official),
        (BROADCAST, official), (BROADCAST, clip("wxyz1234567", BROADCAST.channel_id)),
        (BROADCAST, clip("7654321zyxw", BROADCAST.channel_id))])
    assert len(ranked) == 3
    assert ranked[0] == (OFFICIAL, official)
    assert len({video["video_id"] for _, video in ranked}) == 3


def test_verified_portuguese_recaps_match_but_live_and_simulated_videos_do_not():
    fixture = Fixture(league_id=13, status="FT", kickoff=NOW-timedelta(hours=3))
    for title in ("Palmeiras x Flamengo | MELHORES MOMENTOS | Libertadores",
                  "Palmeiras x Flamengo | RESUMO e GOLS | Libertadores"):
        assert fit(clip(title=title), fixture, "Palmeiras", "Flamengo")
    for title in ("Palmeiras x Flamengo AO VIVO GOLS Libertadores",
                  "Palmeiras x Flamengo SIMULAÇÃO Melhores Momentos Libertadores"):
        assert not fit(clip(title=title), fixture, "Palmeiras", "Flamengo")


def test_sync_persists_alternatives_even_after_an_organizer_was_already_saved(monkeypatch):
    import app.youtube_highlights as youtube
    monkeypatch.setattr(youtube, "configured_channels", lambda: (OFFICIAL, BROADCAST))
    with session_scope() as db:
        db.add(League(source="api", id=2, name="Champions League", season=2026,
                      country="World", kind="Cup", coverage={}))
        db.add_all([Team(source="api", id=40, name="Liverpool"),
                    Team(source="api", id=533, name="Villarreal")])
        db.flush()
        db.add(Fixture(source="api", id=123, league_id=2, season=2026, status="FT",
                       kickoff=NOW-timedelta(hours=3), home_id=40, away_id=533))
    sync_bounded(NOW, fetch=lambda cid: [clip()] if cid == OFFICIAL.channel_id else [])
    sync_bounded(NOW, fetch=lambda cid: [] if cid == OFFICIAL.channel_id else
                 [clip("lmnopqrstuv", BROADCAST.channel_id)])
    with session_scope() as db:
        selected = saved_highlight(db, 123)
        assert selected["video_id"] == "abcdefghijk"
        assert selected["alternatives"][0]["video_id"] == "lmnopqrstuv"
        row = db.get(SportSnapshot, ("football", "youtube", "123"))
        assert len(row.data) == 2
        assert "alternatives" not in row.data[0]


def test_snapshot_never_exposes_invalid_ids_as_alternatives():
    with session_scope() as db:
        db.add(SportSnapshot(sport="football", dataset="youtube", ref="1",
            data=[{"video_id": "abcdefghijk"}, {"video_id": "javascript:"},
                  {"video_id": "lmnopqrstuv"}]))
        db.flush()
        assert saved_highlight(db, 1)["alternatives"] == [{"video_id": "lmnopqrstuv"}]


def test_territorial_fallbacks_prefer_a_different_uploader_over_another_clip_from_the_same_one():
    same_source = [(OFFICIAL, clip(f"{i:011d}")) for i in range(4)]
    fallback = (BROADCAST, clip("lmnopqrstuv", BROADCAST.channel_id))
    ranked = ranked_videos(same_source+[fallback])
    assert ranked[0][0] == OFFICIAL
    assert ranked[1] == fallback


def test_current_european_club_spellings_do_not_hide_the_correct_recap():
    from app.youtube_highlights import valid_fixture_title
    for title, home, away in (
        ("Roma vs Slovan Bratislava Highlights", "AS Roma", "Slovan Bratislava"),
        ("Porto vs PSV Highlights", "FC Porto", "PSV Eindhoven"),
        ("Fenerbahçe vs Slavia Prague Highlights", "Fenerbahçe", "Slavia Praha"),
        ("Napoli vs Bodø/Glimt Highlights", "Napoli", "Bodo/Glimt"),
        ("Stuttgart vs Atletico Madrid Highlights", "VfB Stuttgart", "Atletico Madrid"),
    ):
        assert valid_fixture_title(title, home, away)
    assert not valid_fixture_title("Inter vs PSV Highlights", "FC Porto", "PSV Eindhoven")
