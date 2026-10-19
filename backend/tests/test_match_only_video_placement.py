"""A verified YouTube recap belongs only in the individual match summary."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def code(path):
    return (ROOT / path).read_text(encoding="utf-8")


def test_home_does_not_show_video_cards_or_request_unneeded_feed():
    main = code("frontend/src/main.tsx")
    api = code("backend/app/main.py")
    assert "FeaturedVideoHighlights" not in main
    assert "/api/highlights/featured" not in api
    assert not (ROOT / "frontend/src/featured-video-highlights.tsx").exists()
    assert not (ROOT / "backend/app/featured_highlights.py").exists()
    assert ".featured-video-card" not in code("frontend/src/style.css")


def test_match_summary_contains_only_verified_click_to_play_video():
    main = code("frontend/src/main.tsx")
    tabs = code("frontend/src/match-media-tabs.tsx")
    ui = code("frontend/src/match-youtube-highlights.tsx")
    api = code("backend/app/main.py")
    assert '<MatchMediaTabs key={m.id} match={m}/>' in main
    assert '<MatchYoutubeHighlights match={match}/>' in tabs
    assert 'tab==="summary"' in tabs
    assert "new Set([\"FT\",\"AET\",\"PEN\"])" in ui
    assert "VIDEO_ID.test(video.video_id)" in ui
    assert "/api/fixtures/${match.id}/highlights" in ui
    assert 'onClick={()=>setPlaying(true)}' in ui
    assert 'https://www.youtube-nocookie.com/embed/' in ui
    assert 'https://i.ytimg.com/vi/' in ui
    assert "match-youtube-poster-badge" in ui
    assert "match-youtube-score" in ui
    assert "match.home_goals" in ui
    assert 'target="_blank" rel="noopener noreferrer"' in ui
    assert "@app.get(\"/api/fixtures/{fixture_id}/highlights\")" in api
    assert "saved_highlight(db,fixture_id)" in api


def test_match_video_mobile_and_en_pt_labels():
    css = code("frontend/src/style.css")
    i18n = code("frontend/src/i18n-sports.ts")
    for label in (
        ".match-youtube-verified",
        ".match-youtube-video-title",
        ".match-youtube-poster-badge",
        ".match-youtube-score",
        "@media(max-width:760px)",
        "@media(max-width:480px)",
    ):
        assert label in css
    for source, translations in (
        ("▶ Resumen de goles", ("▶ Goal highlights", "▶ Resumo dos gols")),
        ("Resumen", ("Summary", "Resumo")),
        ("Alineación", ("Lineup", "Escalação")),
    ):
        assert f'  "{source}": ["{translations[0]}", "{translations[1]}"]' in i18n
