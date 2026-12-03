FROM postgres:18-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-boto3 ca-certificates && rm -rf /var/lib/apt/lists/*
COPY backup.py /opt/backup.py
USER postgres
ENTRYPOINT ["python3", "/opt/backup.py"]
