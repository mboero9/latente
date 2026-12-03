"""Exercise actual watchdog termination in a child, never in the test runner."""
import subprocess
import sys
import time
from app.ingest_watchdog import SchedulerWatchdog


def test_blocked_scheduler_exits_nonzero_and_reports_reason():
    child = subprocess.run([sys.executable, "-c", """
import time
from app.ingest_watchdog import SchedulerWatchdog
with SchedulerWatchdog(timeout=.08, interval=.01):
    time.sleep(5)
"""], capture_output=True, text=True, timeout=3)
    assert child.returncode == 1
    assert "ingest_watchdog_timeout" in child.stderr


def test_progress_and_clean_shutdown_do_not_restart():
    with SchedulerWatchdog(timeout=.2, interval=.01) as lease:
        for _ in range(8):
            lease.renew()
            time.sleep(.04)
    assert not lease.thread.is_alive()


def test_one_shot_has_no_watchdog_thread():
    with SchedulerWatchdog(enabled=False, timeout=.01) as lease:
        time.sleep(.03)
    assert lease.thread is None
