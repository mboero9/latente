"""Cross-sport prioritization and safe official YouTube embeds."""
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
def source(path):return (ROOT/path).read_text(encoding="utf-8")
def test_priority_is_argentina_then_mls_then_europe_then_americas():
    src=source("frontend/src/priority-goals.tsx")
    assert 'country==="argentina"||ARG.has(m.league_id)' in src
    assert 'm.league_id===253' in src
    assert 'EUROPE.has(m.league_id)' in src
    assert 'AMERICA.has(m.league_id)' in src
    assert 'a.region-b.region || score(b.match)-score(a.match)' in src
    assert 'event.kind!=="goal"' in src
    assert 'Argentina → MLS → Europa → América' in src
    assert 'match.stale' in src
def test_match_highlights_are_postmatch_privacy_first_and_source_backed():
    ui=source("frontend/src/match-youtube-highlights.tsx")
    main=source("frontend/src/main.tsx")
    api=source("backend/app/main.py")
    worker=source("backend/app/worker.py")
    assert '<MatchMediaTabs key={m.id} match={m}/>' in main
    assert '<MatchYoutubeHighlights match={match}/>' in source("frontend/src/match-media-tabs.tsx")
    # The standalone goals helper still exists, but the home now keeps
    # those incidents in each match's detail screen rather than a second feed.
    assert "<PriorityGoals" not in main
    assert 'new Set(["FT","AET","PEN"])' in ui
    assert 'VIDEO_ID.test(video.video_id)' in ui
    assert 'youtube-nocookie.com/embed/' in ui
    assert 'onClick={()=>setPlaying(true)}' in ui
    assert 'https://i.ytimg.com/vi/' in ui
    assert 'mode="summary"' in source("frontend/src/match-media-tabs.tsx")
    assert '@app.get("/api/fixtures/{fixture_id}/highlights")' in api
    assert 'sync_once as sync_youtube' in worker
    assert 'client.get(url,params={"channel_id":channel_id})' in source("backend/app/youtube_highlights.py")
    for path in ("deploy/railway/nginx.conf.template",
                 "deploy/nginx/nginx.conf","frontend/public/_headers"):
        assert 'frame-src ' in source(path)
        assert 'https://www.youtube-nocookie.com' in source(path)
