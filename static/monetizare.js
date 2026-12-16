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
 *      MONETIZARE.md).
 *
 * Reguli respectate aici:
 *   - Niciun script de reclamă sau de măsurare nu se încarcă înainte de
 *     consimțământul vizitatorului (banner Accept / Refuz).
 *   - Dacă ID-urile sunt goale, nu se încarcă nimic și spațiile de
 *     publicitate rămân ascunse, ca site-ul să arate curat la verificare.
 *   - Alegerea vizitatorului se păstrează local și poate fi schimbată
 *     oricând din linkul „Setări cookies” din subsolul paginii.
 */
const ADSENSE_CLIENT_ID = "";
const GA_MEASUREMENT_ID = "";
const ADSENSE_SLOTS = { top: "", feed: "", footer: "" };

(function () {
  var KEY = 'info24:consent';
  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function store(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  function loadScript(src, attrs) {
    var s = document.createElement('script');
    s.async = true; s.src = src;
    if (attrs) for (var k in attrs) s.setAttribute(k, attrs[k]);
    document.head.appendChild(s);
    return s;
  }

  var started = false;
  function startMonetization() {
    if (started) return; started = true;
    if (GA_MEASUREMENT_ID) {
      loadScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_MEASUREMENT_ID));
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', GA_MEASUREMENT_ID, { anonymize_ip: true });
    }
    if (ADSENSE_CLIENT_ID) {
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
  }

  function banner() {
    if (document.getElementById('cookieBanner')) return;
    var box = document.createElement('div');
    box.id = 'cookieBanner';
    box.className = 'cookie-banner';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Consimțământ cookies');
    var base = document.body.getAttribute('data-base') || '';
    box.innerHTML =
      '<p>Folosim cookies esențiale pentru funcționarea site-ului. Cu acordul tău, ' +
      'folosim și cookies pentru măsurarea traficului (Google Analytics) și pentru ' +
      'reclame (Google AdSense). Detalii în <a href="' + base + 'cookies.html">Politica de cookies</a>.</p>' +
      '<div class="cookie-actions">' +
      '<button type="button" id="cookieRefuse" class="outline">Refuz</button>' +
      '<button type="button" id="cookieAccept" class="primary">Accept</button></div>';
    document.body.appendChild(box);
    document.getElementById('cookieAccept').addEventListener('click', function () {
      store('accepted'); box.remove(); startMonetization();
    });
    document.getElementById('cookieRefuse').addEventListener('click', function () {
      store('refused'); box.remove();
    });
  }

  function init() {
    document.querySelectorAll('[data-cookie-settings]').forEach(function (el) {
      el.addEventListener('click', function (ev) { ev.preventDefault(); banner(); });
    });
    var choice = stored();
    if (choice === 'accepted') startMonetization();
    else if (choice !== 'refused') banner();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
