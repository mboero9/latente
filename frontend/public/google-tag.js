/* Google Ads and GA4 base configuration for Latente.
 * Pageviews are engagement metrics, NOT sales, revenue or paid sponsorships.
 * Google Ads "Vista de una página" is measured only when the home landing
 * page initially loads. Keep this page-view action SECONDARY (observation
 * only) in Google Ads: it must not optimize paid bids as a business result.
 * Never send it on SPA navigation, scoreboard polling or every page.
 *
 * Google Tag Manager also runs on this page. Audit GTM for an existing
 * conversion tag with the same label to avoid duplicate reporting.
 */
window.dataLayer = window.dataLayer || [];
function gtag(){ window.dataLayer.push(arguments); }
gtag('js', new Date());
gtag('config', 'AW-18447823536');
gtag('config', 'G-WGKG57N8FD');

// Google Ads "Vista de una página": only the Latente homepage on full load.
// The site-wide consent defaults are installed by /consent.js beforehand.
if (window.location.pathname === "/" &&
    (!window.location.hash || window.location.hash === "#" || window.location.hash === "#/")) {
  gtag('event', 'conversion', {
    'send_to': 'AW-18447823536/99qXCJzokJwdELDlzdxE'
  });
}
