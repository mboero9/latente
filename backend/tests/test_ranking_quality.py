from types import SimpleNamespace
from app.ranking_quality import scorer_ranking_issue


def scorer(i, goals, team=1):
    return SimpleNamespace(player_id=i, team_id=team, goals=goals)


def test_scorer_ranking_rejects_zero_goals():
    assert scorer_ranking_issue([scorer(1, 2), scorer(2, 0)], 50)


def test_scorer_ranking_rejects_truncated_late_season():
    assert scorer_ranking_issue([scorer(1, 2), scorer(2, 1), scorer(3, 1)], 70)


def test_scorer_ranking_allows_short_early_season():
    assert scorer_ranking_issue([scorer(1, 2), scorer(2, 1)], 3) is None


def test_scorer_ranking_allows_real_full_season():
    assert scorer_ranking_issue([scorer(i, 20-i) for i in range(1, 15)], 100) is None


def test_scorer_ranking_rejects_duplicate_identity():
    assert scorer_ranking_issue([scorer(1, 5), scorer(1, 4)], 1)
