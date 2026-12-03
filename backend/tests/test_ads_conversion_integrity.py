"""The existing page-view observation must never claim sales or revenue."""
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def test_home_page_view_observation_does_not_claim_sales_or_revenue():
    google_tag = (ROOT / "frontend/public/google-tag.js").read_text(encoding="utf-8")
    html = (ROOT / "frontend/index.html").read_text(encoding="utf-8")
    assert "gtag('config', 'AW-18447823536')" in google_tag
    assert "gtag('config', 'G-WGKG57N8FD')" in google_tag
    # The current tag observes only a full home load. Execute it with isolated
    # browser globals; do not change advertising code or account configuration.
    result = subprocess.run(["node", "-e", """
      const vm=require('node:vm'); const source=JSON.parse(process.argv[1]);
      const cases=[['/',''],['/','#/'],['/','#/sport/f1'],['/partidos-hoy/','']];
      const out=cases.map(([pathname,hash])=>{
        const window={location:{pathname,hash}};
        vm.runInNewContext(source,{window,Date});
        return window.dataLayer.filter(x=>x[0]==='event').map(x=>Array.from(x));
      }); console.log(JSON.stringify(out));
    """, json.dumps(google_tag)], capture_output=True, text=True, check=True)
    home, home_hash, sport, article = json.loads(result.stdout)
    assert len(home) == len(home_hash) == 1
    assert sport == article == []
    assert home[0][1] == "conversion"
    assert set(home[0][2]) == {"send_to"}  # no value, currency, or purchase data
    assert "one page-view conversion per document load" not in html
    assert "<script src=\"/google-tag.js\"></script>" in html


def test_adsense_verification_remains_in_place():
    html = (ROOT / "frontend/index.html").read_text(encoding="utf-8")
    ads_txt = (ROOT / "frontend/public/ads.txt").read_text(encoding="utf-8")
    assert "google-adsense-account" in html
    assert "ca-pub-9760821039036895" in html
    assert "pub-9760821039036895" in ads_txt
