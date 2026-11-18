"""One-off, safe mail-authentication diagnosis run inside Railway.

Never logs the Resend API token, DKIM public key, or recipient addresses.
"""
import logging
import os
from email.utils import parseaddr

import httpx

log = logging.getLogger("latente.mail_auth")


def sender_domain(raw: str) -> str:
    return (parseaddr(raw or "")[1].rsplit("@", 1)[-1] or "").lower()


def diagnose() -> dict:
    key = os.getenv("SUBSCRIPTION_RESEND_API_KEY", "").strip()
    main = sender_domain(os.getenv("SUBSCRIPTION_RESEND_FROM", ""))
    backup = sender_domain(os.getenv("SUBSCRIPTION_RESEND_FALLBACK_FROM", ""))
    report = {"primary": main, "backup": backup, "domains": {}, "dns": {}}
    if not key:
        log.warning("mail_auth_no_resend_key")
        return report
    try:
        with httpx.Client(timeout=9, follow_redirects=False) as client:
            response = client.get("https://api.resend.com/domains",
                                  headers={"Authorization": "Bearer " + key})
            if response.status_code == 200:
                body = response.json()
                for item in body.get("data", []):
                    if not isinstance(item, dict):
                        continue
                    name = str(item.get("name") or "").lower()
                    if not name:
                        continue
                    report["domains"][name] = str(item.get("status") or "unknown")
            else:
                log.warning("mail_auth_resend_domain_api status=%s", response.status_code)
            # DNS-over-HTTPS reports whether records exist, not authentication
            # results of the previous delivered message.
            for name in sorted({main, backup, "latente.ar", "latente.cfd"} - {""}):
                checks = {}
                for label, hostname in [
                    ("dmarc", "_dmarc." + name),
                    ("dkim", "resend._domainkey." + name),
                    ("spf", "send." + name),
                ]:
                    try:
                        query = client.get(
                            "https://dns.google/resolve",
                            params={"name": hostname, "type": "TXT"},
                            timeout=5,
                        )
                        rows = query.json().get("Answer", []) if query.status_code == 200 else []
                        values = [str(row.get("data", "")) for row in rows if isinstance(row, dict)]
                        match = ("v=DMARC1" if label == "dmarc" else
                                 "v=spf1" if label == "spf" else "p=")
                        checks[label] = any(match.lower() in v.lower() for v in values)
                        if label == "dmarc" and checks[label]:
                            checks["dmarc_policy"] = next((policy for policy in ("reject", "quarantine", "none")
                                if any("p=" + policy in v.lower() for v in values)), "unknown")
                    except (httpx.HTTPError, ValueError, KeyError):
                        checks[label] = None
                report["dns"][name] = checks
    except (httpx.HTTPError, ValueError, TypeError) as exc:
        log.warning("mail_auth_diagnostic_error=%s", type(exc).__name__)
    log.info("mail_auth_status primary_domain=%s fallback_domain=%s resend=%s dns=%s",
             report["primary"], report["backup"], report["domains"], report["dns"])
    return report
