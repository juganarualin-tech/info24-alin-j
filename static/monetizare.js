'use strict';
/* INFO24 — monetizare (AdSense + Analytics), pregătită dar INERTĂ.
 *
 * Cum se activează (vezi MONETIZARE.md din rădăcina repo-ului):
 *   1. Completează ADSENSE_CLIENT_ID cu ID-ul tău de publisher AdSense
 *      (format "ca-pub-XXXXXXXXXXXXXXXX") și GA_MEASUREMENT_ID cu ID-ul
 *      Google Analytics (format "G-XXXXXXXXXX"). Nu inventa ID-uri.
 *   2. Opțional: completează ADSENSE_SLOTS cu ID-urile unităților de
 *      reclamă create în AdSense pentru spațiile marcate pe pagini.
 *      Dacă le lași goale, funcționează doar reclamele automate (Auto Ads).
 *   3. Adaugă fișierul ads.txt în rădăcina domeniului (linia exactă e în
 *      MONETIZARE.md) și activează mesajul GDPR certificat din AdSense
 *      (Privacy & messaging) pentru vizitatorii din SEE.
 *
 * Consimțământ granular (Legea 506/2004 + GDPR):
 *   - Accept toate / Refuz toate la fel de vizibile; alegeri separate
 *     pentru măsurare trafic și publicitate; nimic prebifat.
 *   - Niciun script Google nu se încarcă înainte de consimțământ și
 *     niciunul dacă ID-urile sunt goale (spațiile rămân ascunse).
 *   - Alegerea se păstrează local cu data exprimării și se cere din
 *     nou după 12 luni; se poate schimba oricând din „Setări cookies”.
 */
const ADSENSE_CLIENT_ID = "";
const GA_MEASUREMENT_ID = "";
const ADSENSE_SLOTS = { top: "", feed: "", footer: "" };

(function () {
  var KEY = 'info24:consent';
  var MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000; // 12 luni

  function readConsent() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      if (raw === 'accepted') return { analytics: true, ads: true, ts: 0, legacy: true };
      if (raw === 'refused') return { analytics: false, ads: false, ts: 0, legacy: true };
      var c = JSON.parse(raw);
      if (!c || typeof c.ts !== 'number') return null;
      if (Date.now() - c.ts > MAX_AGE_MS) return null; // expirat: întrebăm din nou
      return { analytics: !!c.analytics, ads: !!c.ads, ts: c.ts };
    } catch (e) { return null; }
  }
  function saveConsent(analytics, ads) {
    try {
      localStorage.setItem(KEY, JSON.stringify(
        { analytics: !!analytics, ads: !!ads, ts: Date.now() }));
    } catch (e) {}
  }

  function loadScript(src, attrs) {
    var s = document.createElement('script');
    s.async = true; s.src = src;
    if (attrs) for (var k in attrs) s.setAttribute(k, attrs[k]);
    document.head.appendChild(s);
    return s;
  }

  var startedAnalytics = false, startedAds = false;
  function startAnalytics() {
    if (startedAnalytics || !GA_MEASUREMENT_ID) return;
    startedAnalytics = true;
    loadScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_MEASUREMENT_ID));
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_MEASUREMENT_ID, { anonymize_ip: true });
  }
  function startAds() {
    if (startedAds || !ADSENSE_CLIENT_ID) return;
    startedAds = true;
    loadScript('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' +
      encodeURIComponent(ADSENSE_CLIENT_ID), { crossorigin: 'anonymous' });
    document.querySelectorAll('.ad-slot').forEach(function (slot) {
      var slotId = ADSENSE_SLOTS[slot.getAttribute('data-ad-position')] || '';
      if (!slotId) return; // fără unitate creată: rămâne ascuns, merg Auto Ads
      var ins = document.createElement('ins');
      ins.className = 'adsbygoogle';
      ins.style.display = 'block';
      ins.setAttribute('data-ad-client', ADSENSE_CLIENT_ID);
      ins.setAttribute('data-ad-slot', slotId);
      ins.setAttribute('data-ad-format', 'auto');
      ins.setAttribute('data-full-width-responsive', 'true');
      slot.appendChild(ins);
      slot.hidden = false;
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
    });
  }
  function applyConsent(c) {
    if (!c) return;
    if (c.analytics) startAnalytics();
    if (c.ads) startAds();
  }

  function banner() {
    if (document.getElementById('cookieBanner')) return;
    var current = readConsent();
    var box = document.createElement('div');
    box.id = 'cookieBanner';
    box.className = 'cookie-banner';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Consimțământ cookies');
    var base = document.body.getAttribute('data-base') || '';
    box.innerHTML =
      '<div class="cookie-text"><p>Folosim stocare strict necesară pentru funcționarea site-ului. ' +
      'Cu acordul tău, folosim și cookies pentru măsurarea traficului (Google Analytics) ' +
      'și pentru reclame (Google AdSense). Poți accepta sau refuza la fel de ușor. ' +
      'Detalii în <a href="' + base + 'cookies.html">Politica de cookies</a>.</p>' +
      '<div class="cookie-toggles">' +
      '<label class="cookie-toggle"><input type="checkbox" id="consentAnalytics"' +
      (current && current.analytics ? ' checked' : '') +
      '> Măsurare trafic (Analytics)</label>' +
      '<label class="cookie-toggle"><input type="checkbox" id="consentAds"' +
      (current && current.ads ? ' checked' : '') +
      '> Publicitate (AdSense)</label>' +
      '</div></div>' +
      '<div class="cookie-actions">' +
      '<button type="button" id="cookieRefuseAll" class="outline">Refuz toate</button>' +
      '<button type="button" id="cookieSave" class="outline">Salvează alegerile</button>' +
      '<button type="button" id="cookieAcceptAll" class="primary">Accept toate</button></div>';
    document.body.appendChild(box);
    function finish(analytics, ads) {
      saveConsent(analytics, ads);
      box.remove();
      applyConsent({ analytics: analytics, ads: ads });
    }
    document.getElementById('cookieAcceptAll').addEventListener('click', function () { finish(true, true); });
    document.getElementById('cookieRefuseAll').addEventListener('click', function () { finish(false, false); });
    document.getElementById('cookieSave').addEventListener('click', function () {
      finish(document.getElementById('consentAnalytics').checked,
             document.getElementById('consentAds').checked);
    });
  }

  function init() {
    document.querySelectorAll('[data-cookie-settings]').forEach(function (el) {
      el.addEventListener('click', function (ev) { ev.preventDefault(); banner(); });
    });
    var choice = readConsent();
    if (choice && !choice.legacy) applyConsent(choice);
    else banner(); // prima vizită, alegere expirată sau format vechi: întrebăm (din nou)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
