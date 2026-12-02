#!/usr/bin/env python3
"""Alert/recover the existing hourly publisher; never publish content here."""
from __future__ import annotations

import json
import os
from urllib.request import Request, urlopen

TITLE = "[P1] Generador web horario: fallos consecutivos o contenido desactualizado"


def consecutive_failures(runs: list[dict], current_id: int, failed: bool) -> int:
    if not failed:
        return 0
    count = int(failed)
    for run in runs:
        if run.get("id") == current_id or run.get("status") != "completed":
            continue
        if run.get("conclusion") == "success":
            break
        if run.get("conclusion") in {"failure", "timed_out", "cancelled", "action_required"}:
            count += 1
    return count


def scheduled_recovery(runs: list[dict], current_id: int, event: str, failed: bool) -> bool:
    if failed or event != "schedule":
        return False
    # The current scheduled run is publicly verified. Require another scheduled
    # success since the last failure; manual runs alone never close an incident.
    for run in runs:
        if run.get("id") == current_id or run.get("status") != "completed":
            continue
        if run.get("conclusion") != "success":
            return False
        if run.get("event") == "schedule":
            return True
    return False


def main() -> None:
    token = os.environ["GITHUB_TOKEN"]
    repo = os.environ["GITHUB_REPOSITORY"]
    current = int(os.environ["GITHUB_RUN_ID"])
    failed = os.environ["SOCIAL_JOB_STATUS"] != "success"

    def github(path: str, data=None, method=None):
        body = json.dumps(data).encode() if data is not None else None
        req = Request("https://api.github.com/repos/" + repo + path, data=body,
                      method=method or ("POST" if body else "GET"), headers={
                          "Authorization": "Bearer " + token,
                          "Accept": "application/vnd.github+json",
                          "Content-Type": "application/json",
                          "User-Agent": "LatenteHourlyWatchdog"})
        with urlopen(req, timeout=25) as response:
            return json.load(response)

    runs = github("/actions/workflows/social-horario-web.yml/runs?per_page=30")["workflow_runs"]
    failures = consecutive_failures(runs, current, failed)
    issues = github("/issues?state=open&creator=github-actions%5Bbot%5D&per_page=100")
    issue = next((row for row in issues if row.get("title") == TITLE and not row.get("pull_request")), None)
    link = "https://github.com/" + repo + "/actions/runs/" + str(current)
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    text = ("\n### Salud del generador web\n\nRun: " + link +
            "\n\nFallos consecutivos: " + str(failures) +
            "\n\nEl próximo cron reintenta con el mismo publicador. No se alteran ingesta, publicidad ni secretos.\n")
    if summary:
        with open(summary, "a", encoding="utf-8") as stream:
            stream.write(text)
    if failed and failures >= 2:
        body = ("Fallaron " + str(failures) + " ejecuciones consecutivas del generador/verificador web.\n\n"
                "Última evidencia: " + link + "\n\n"
                "Cada ejecución reintenta tres veces. La publicación exige fuentes recientes y JPEG válidos; "
                "la verificación HTTPS comprueba fecha, todos los hashes y las imágenes. "
                "La siguiente ejecución programada vuelve a intentar la recuperación. "
                "Cerrar solo después de dos ejecuciones automáticas correctas con validación pública.")
        if issue:
            github("/issues/" + str(issue["number"]), {"body": body}, "PATCH")
        else:
            github("/issues", {"title": TITLE, "body": body})
        print("::error::Alerta P1 registrada tras", failures, "fallos consecutivos")
    elif issue and scheduled_recovery(runs, current, os.environ.get("GITHUB_EVENT_NAME", ""), failed):
        github("/issues/" + str(issue["number"]) + "/comments", {
            "body": "Recuperación comprobada en dos ejecuciones programadas con verificación pública de fecha y JPEG. " + link})
        github("/issues/" + str(issue["number"]), {"state": "closed", "state_reason": "completed"}, "PATCH")
        print("Recuperación automática confirmada")
    else:
        print("Salud registrada; fallos consecutivos:", failures)


if __name__ == "__main__":
    main()
