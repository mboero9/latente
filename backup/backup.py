"""Atomic PostgreSQL backups to S3-compatible Railway bucket; keep last two.

Never deletes previous backups unless the new archive was uploaded and verified.
"""
import datetime as dt
import os
import subprocess
import tempfile
from urllib.parse import urlsplit, unquote, parse_qs
import boto3

PREFIX = "postgres/"
KEEP = 2


def main():
    # Railway cron cannot express exact 48-hour intervals across month edges.
    # Run daily, but write on even UTC epoch days only (unless initial manual run).
    today = dt.datetime.now(dt.timezone.utc).date()
    if (today - dt.date(1970, 1, 1)).days % 2:
        print("backup_skipped cadence=48h")
        return
    required = ("DATABASE_URL", "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "AWS_ENDPOINT_URL", "AWS_S3_BUCKET")
    missing = [key for key in required if not os.getenv(key)]
    if missing:
        raise RuntimeError("Missing backup configuration: " + ", ".join(missing))
    s3 = boto3.client(
        "s3", endpoint_url=os.environ["AWS_ENDPOINT_URL"],
        aws_access_key_id=os.environ["AWS_ACCESS_KEY_ID"],
        aws_secret_access_key=os.environ["AWS_SECRET_ACCESS_KEY"],
        region_name=os.getenv("AWS_DEFAULT_REGION", "us-east-1"),
    )
    bucket = os.environ["AWS_S3_BUCKET"]
    stamp = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    key = f"{PREFIX}latente-{stamp}.dump"
    with tempfile.TemporaryDirectory() as tmp:
        path = os.path.join(tmp, "postgres.dump")
        env = os.environ.copy()
        # psycopg driver URL is not a valid libpq URL; Railway provides postgres://.
        url = urlsplit(env.pop("DATABASE_URL").replace("postgresql+psycopg://", "postgresql://", 1))
        env.update(PGHOST=url.hostname or "", PGPORT=str(url.port or 5432),
                   PGUSER=unquote(url.username or ""), PGPASSWORD=unquote(url.password or ""),
                   PGDATABASE=unquote(url.path.lstrip("/")))
        sslmode = parse_qs(url.query).get("sslmode", [None])[0]
        if sslmode:
            env["PGSSLMODE"] = sslmode
        subprocess.run(["pg_dump", "--format=custom", "--no-owner", "--no-acl",
                        "--file", path], env=env, check=True, timeout=1800)
        size = os.path.getsize(path)
        if size < 1024:
            raise RuntimeError("Refusing suspiciously small PostgreSQL dump")
        s3.upload_file(path, bucket, key)
        remote = s3.head_object(Bucket=bucket, Key=key)
        if int(remote["ContentLength"]) != size:
            raise RuntimeError("Backup size verification failed; retention skipped")
    objects = []
    pager = s3.get_paginator("list_objects_v2")
    for page in pager.paginate(Bucket=bucket, Prefix=PREFIX):
        objects.extend(x for x in page.get("Contents", []) if x["Key"].endswith(".dump"))
    objects.sort(key=lambda x: x["Key"], reverse=True)
    for item in objects[KEEP:]:
        s3.delete_object(Bucket=bucket, Key=item["Key"])
    print(f"backup_success key={key} bytes={size} retained={min(len(objects), KEEP)} pruned={max(0,len(objects)-KEEP)}")


if __name__ == "__main__":
    main()
