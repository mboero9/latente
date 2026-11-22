#!/bin/sh
# Runs independently of Nginx. Search notification failures never interrupt the site.
set -u
expected=$(cat /usr/share/nginx/html/search-release.txt)
count=$(cat /etc/nginx/indexnow-count.txt)
if [ "$count" = "0" ]; then
  echo 'IndexNow: no changed canonical pages to notify.'
  exit 0
fi
attempt=0
while [ "$attempt" -lt 40 ]; do
  published=$(curl --fail --silent --max-time 15 --header 'Cache-Control: no-cache' https://latente.ar/search-release.txt || true)
  if [ "$published" = "$expected" ]; then
    key=$(curl --fail --silent --max-time 15 https://latente.ar/a936a29c3113c0afd13efc7a7b1af6b2.txt || true)
    if [ "$key" = 'a936a29c3113c0afd13efc7a7b1af6b2' ]; then
      status=$(curl --silent --show-error --max-time 45 --output /tmp/indexnow-response --write-out '%{http_code}' --header 'Content-Type: application/json; charset=utf-8' --data-binary @/etc/nginx/indexnow-payload.json https://api.indexnow.org/indexnow) || status=network-error
      case "$status" in
        200) echo "IndexNow: accepted $count canonical URLs (HTTP 200), release=$expected"; exit 0 ;;
        202) echo "IndexNow: received $count canonical URLs, key validation pending (HTTP 202), release=$expected"; exit 0 ;;
        *) echo "IndexNow: notification failed (HTTP $status), release=$expected" >&2; exit 1 ;;
      esac
    fi
  fi
  attempt=$((attempt + 1))
  sleep 15
done
echo "IndexNow: public release verification timed out; no URLs submitted, release=$expected" >&2
exit 1
