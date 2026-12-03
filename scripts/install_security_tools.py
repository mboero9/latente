#!/usr/bin/env python3
"""Install fixed official release assets only after SHA-256 verification."""
import hashlib
import io
import json
import platform
import tarfile
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]


def install():
    if platform.system() != "Linux" or platform.machine() not in {"x86_64", "AMD64"}:
        raise SystemExit("Locked security binaries require Linux x86_64")
    target = ROOT / ".tools"
    target.mkdir(exist_ok=True, mode=0o700)
    (ROOT / ".reports").mkdir(exist_ok=True, mode=0o700)
    lock = json.loads((ROOT / "security/tools.lock.json").read_text())
    for name, spec in lock["tools"].items():
        if name not in {"opengrep", "trivy", "gitleaks"}:
            raise ValueError("Unexpected tool")
        request = Request(spec["url"], headers={"User-Agent": "LatenteSecurityInstaller"})
        with urlopen(request, timeout=90) as response:
            blob = response.read(220_000_001)
        if len(blob) > 220_000_000 or hashlib.sha256(blob).hexdigest() != spec["sha256"]:
            raise ValueError("Security tool digest mismatch: " + name)
        if spec["archive"] == "tar.gz":
            with tarfile.open(fileobj=io.BytesIO(blob), mode="r:gz") as archive:
                # Read a single exact member; never extract filesystem paths.
                member = archive.getmember(name)
                if not member.isfile() or member.size > 220_000_000:
                    raise ValueError("Invalid tool archive")
                binary = archive.extractfile(member).read()
        else:
            binary = blob
        path = target / name
        path.write_bytes(binary)
        path.chmod(0o700)
        print(name, spec["version"], "SHA-256 verified")


if __name__ == "__main__":
    install()
