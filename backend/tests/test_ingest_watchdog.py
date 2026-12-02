from app.worker import watchdog_expired


def test_watchdog_boundary():
    assert not watchdog_expired(100, 999)
    assert watchdog_expired(100, 1000)


def test_watchdog_progress_renews_deadline():
    assert not watchdog_expired(950, 1000)
