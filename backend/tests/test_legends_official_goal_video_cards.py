"""Goal of the Century, Getafe solo, Ronaldo's bicycle kick and Pelé's 1958 final."""
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]

def test_all_four_authentic_clips_and_rights_holders():
    data=(ROOT/"frontend/src/football-legends-goals.ts").read_text(encoding="utf-8")
    assert 'messi:{' in data and 'youtubeId:"_OlTuc_t_BY"' in data
    assert 'maradona:{' in data and 'youtubeId:"Da_CDPRG2j0"' in data
    assert 'cristiano:{' in data and 'youtubeId:"c_JlCriK3fY"' in data
    assert 'pele:{' in data and 'youtubeId:"bUTRZGCiiFs"' in data
    assert "FC Barcelona · canal oficial" in data
    assert data.count("FIFA · canal oficial")==2
    assert "Real Madrid · canal oficial" in data
    assert "final del Mundial 1958" in data
    assert "Gol del Siglo" in data
    assert "shortClipUrl:" in data

def test_four_click_to_play_small_videos_below_images():
    ui=(ROOT/"frontend/src/football-legends.tsx").read_text(encoding="utf-8")
    css=(ROOT/"frontend/src/style.css").read_text(encoding="utf-8")
    assert "function HistoricGoalVideo" in ui
    assert "useState(false)" in ui
    assert 'https://i.ytimg.com/vi/' in ui
    assert 'https://www.youtube-nocookie.com/embed/' in ui
    assert 'onClick={()=>setPlay(true)}' in ui
    assert 'loading="lazy"' in ui
    assert 'title={clip.title}' in ui
    assert ui.index("<LegendHeader player={p} large={!compact}/>") < ui.index("<HistoricGoalVideo id={p.id}/>")
    assert "clip.shortClipUrl" in ui
    assert ".legend-goal-frame iframe" in css
    assert "aspect-ratio:16/9" in css
    assert ".legend-goal-trigger:focus-visible" in css
