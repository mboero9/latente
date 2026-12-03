"""Monotonic main-loop lease. Railway ALWAYS restarts an expired process."""
import logging
import os
import threading
import time


class SchedulerWatchdog:
    def __init__(self, *, enabled=True, timeout=900, interval=15):
        if timeout <= 0 or interval <= 0:
            raise ValueError("Watchdog intervals must be positive")
        self.enabled = enabled
        self.timeout = timeout
        self.interval = interval
        self.last_progress = time.monotonic()
        self.done = threading.Event()
        self.thread = None

    def renew(self):
        self.last_progress = time.monotonic()

    def _watch(self):
        while not self.done.wait(self.interval):
            if time.monotonic() - self.last_progress >= self.timeout:
                logging.getLogger("latente.worker").critical(
                    "ingest_watchdog_timeout: restarting stalled scheduler")
                # A blocked DB/network call cannot run finally/raise in the
                # main thread. Exit releases the PostgreSQL session leader
                # lock; the existing Railway restart policy starts one worker.
                os._exit(1)

    def __enter__(self):
        if self.enabled:
            self.thread = threading.Thread(target=self._watch,
                                           name="ingest-watchdog", daemon=True)
            self.thread.start()
        return self

    def __exit__(self, *exc):
        self.done.set()
        if self.thread:
            self.thread.join(timeout=self.interval + 1)
