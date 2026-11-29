#!/usr/bin/env python3
"""Audit the PR's static documents without depending on the live deployment."""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import copyfile, copytree
from tempfile import TemporaryDirectory
from threading import Thread

from check_adsense_public import audit

ROOT = Path(__file__).resolve().parents[1]


class StaticHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


@contextmanager
def candidate_site(frontend=ROOT / "frontend"):
    # Vite copies public/ to the output root alongside the app's index.html.
    # This check covers the static documents; the Railway job checks Nginx.
    with TemporaryDirectory(prefix="latente-adsense-") as directory:
        copytree(frontend / "public", directory, dirs_exist_ok=True)
        copyfile(frontend / "index.html", Path(directory) / "index.html")
        handler = partial(StaticHandler, directory=directory)
        with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
            thread = Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                yield f"http://127.0.0.1:{server.server_port}"
            finally:
                server.shutdown()
                thread.join()


def main():
    with candidate_site() as base:
        return audit(base)


if __name__ == "__main__":
    raise SystemExit(main())
