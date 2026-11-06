"""Consent and privacy pages are real, indexable and connected to the website."""
from pathlib import Path

BASE=Path(__file__).resolve().parents[2]
def read(p):return (BASE/p).read_text(encoding="utf-8")

def test_google_consent_is_pushed_before_tags():
    html=read("frontend/index.html")
    js=read("frontend/public/consent.js")
    assert html.index('/consent.js') < html.index('<!-- Google Tag Manager -->')
    assert html.index('/consent.js') < html.index('/google-tag.js')
    assert 'consent("default"' in js and 'consent("update"' in js
    for category in ("ad_storage","analytics_storage","ad_user_data","ad_personalization"):
        assert category in js
    assert "latenteManageCookies" in js
    assert "dataLayer.push(arguments)" in js
    assert "dataLayer.push([\"consent\"" not in js
    assert 'gtag("consent", command, settings)' in js

def test_three_privacy_languages_and_navigation():
    sitemap=read("frontend/public/sitemap.xml")
    main=read("frontend/src/main.tsx")
    for language,prefix in (("es",""),("en","en/"),("pt","pt/")):
        url=prefix+"privacidad.html"
        html=read("frontend/public/"+url)
        assert "mailto:" in html
        assert "consent=manage" in html
        assert "https://latente.cfd/"+url in sitemap
        assert "/"+url in main
        for name in ("sobre-latente.html","metodologia.html","publicidad.html"):
            assert "/"+url in read("frontend/public/"+prefix+name)

def test_privacy_disclosures_and_terms_are_linked_in_all_languages():
    sitemap=read("frontend/public/sitemap.xml")
    main=read("frontend/src/main.tsx")
    for prefix in ("","en/","pt/"):
        privacy=read("frontend/public/"+prefix+"privacidad.html")
        terms=prefix+"terminos-condiciones.html"
        page=read("frontend/public/"+terms)
        assert "policies.google.com/technologies/partner-sites" in privacy
        assert "myadcenter.google.com" in privacy
        assert f'href="/{terms}"' in privacy
        assert f'href="https://latente.cfd/{terms}"' in page
        assert f'href="/{prefix}privacidad.html"' in page
        assert f"https://latente.cfd/{terms}" in sitemap
        assert f'"/{terms}"' in main
