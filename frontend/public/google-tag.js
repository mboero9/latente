/* Google Ads and GA4 base configuration for Latente.
 * Pageviews are engagement metrics, NEVER revenue or payable conversions.
 * Conversions should only be sent for a real, verified business outcome
 * (e.g. confirmed paid sponsorship), with its actual monetary value.
 * Do not fire conversion events on document load, client-side navigation
 * or fixtures/scoreboard polling.
 *
 * Google Tag Manager also runs on this page. Audit the GTM container for
 * imported Google Ads "page_view" conversion tags before enabling paid bids.
 */
window.dataLayer = window.dataLayer || [];
function gtag(){ window.dataLayer.push(arguments); }
gtag('js', new Date());
gtag('config', 'AW-18447823536');
gtag('config', 'G-WGKG57N8FD');
