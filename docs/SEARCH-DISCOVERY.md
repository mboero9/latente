# Search and AI discovery

Canonical website: https://latente.ar/. The old latente.cfd domain redirects permanently, preserving paths and query strings. Keep that redirect while old links are in use.

## Search engines

- Google Search Console domain property: `sc-domain:latente.ar`. Submit `https://latente.ar/sitemap.xml` there. Google does not use IndexNow, and the retired Google/Bing sitemap ping URLs must not be used.
- Railway builds a hash manifest of the sitemap pages. On startup, a background notifier waits until the exact release marker and public key are visible at latente.ar, then sends new, changed and removed canonical URLs to `https://api.indexnow.org/indexnow`. Unchanged page hashes are not resubmitted on a new build. Participating engines share these notifications; separate repeated submissions to every engine are unnecessary.
- The IndexNow key in `scripts/indexnow-config.json` and its matching root text file are **public domain-control proof**, not an account credential. No search engine account secret is embedded in the site.
- Before notifying, the script checks the deployed key, robots, sitemap and llms files on the canonical public host. An HTML SPA fallback does not qualify as verification.
- HTTP 200 means the notification was accepted. HTTP 202 means received with key validation pending. Neither proves indexing, ranking or traffic.
- Runtime logs report the count and HTTP status. A notification failure does not interrupt Nginx. `search-discovery.yml` remains a manual recovery option; automatic publication notices do not depend on GitHub Actions runners. Container restarts may resend the deployment's pending batch. No timer repeatedly sends unchanged pages.

## AI search

`robots.txt` explicitly permits OAI-SearchBot, Claude-SearchBot and PerplexityBot under the same operational endpoint exclusions as ordinary crawlers. It does not exempt these agents from rate limits or change access to private data.

`/datos-deportivos.html` is a human-readable source directory with English and Portuguese references. `/llms.txt` is an optional navigation aid to real public pages, not a required search protocol or a promise of inclusion. Search access is distinct from model training; this change does not grant a new data redistribution or training license.

The main interactive app needs JavaScript. Static guides and the source directory can be read without it. Do not add hash-fragment URLs as independent sitemap pages, invent live scores, label delayed data as official, or advertise a bulk API without verifying provider rights.

## Verification

```bash
python -m unittest discover -s scripts/tests -p 'test_search_discovery.py'
python scripts/submit-indexnow.py --all --dry-run
```

Inspect actual indexing in Google Search Console and Bing Webmaster Tools. Geographic availability, crawl permissions and notification acceptance do not guarantee worldwide rankings or citations by an AI product.
