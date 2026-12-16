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

/* Linkuri sociale „Urmărește Info24” — se completează DOAR cu adresele
 * reale ale conturilor lui Alin, după ce sunt create (vezi MONETIZARE.md).
 * Cât timp o valoare e goală, butonul ei NU apare pe site. Nu pune aici
 * pagini ale altora cu nume asemănător.
 * Exemplu după creare: facebook: "https://www.facebook.com/info24..." */
const SOCIAL_LINKS = { facebook: "", tiktok: "", instagram: "", whatsapp: "" };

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

  /* Casetă compactă: primul strat e mic (text scurt + Refuz/Accept egale).
   * Alegerile separate stau sub „Personalizează” și se deschid doar la cerere. */
  function banner(expanded) {
    if (document.getElementById('cookieBanner')) return;
    var current = readConsent();
    var box = document.createElement('div');
    box.id = 'cookieBanner';
    box.className = 'cookie-banner';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Consimțământ cookies');
    var base = document.body.getAttribute('data-base') || '';
    box.innerHTML =
      '<p class="cookie-text">Cookies necesare + opțional Analytics/AdSense, doar cu acordul tău. ' +
      '<a href="' + base + 'cookies.html">Detalii</a> · ' +
      '<button type="button" id="cookiePersonalize" class="cookie-linkbtn" aria-expanded="' +
      (expanded ? 'true' : 'false') + '" aria-controls="cookiePrefs">Personalizează</button></p>' +
      '<div class="cookie-actions">' +
      '<button type="button" id="cookieRefuseAll" class="outline">Refuz toate</button>' +
      '<button type="button" id="cookieAcceptAll" class="primary">Accept toate</button></div>' +
      '<div class="cookie-prefs" id="cookiePrefs"' + (expanded ? '' : ' hidden') + '>' +
      '<label class="cookie-toggle"><input type="checkbox" id="consentAnalytics"' +
      (current && current.analytics ? ' checked' : '') +
      '> Măsurare trafic (Analytics)</label>' +
      '<label class="cookie-toggle"><input type="checkbox" id="consentAds"' +
      (current && current.ads ? ' checked' : '') +
      '> Publicitate (AdSense)</label>' +
      '<button type="button" id="cookieSave" class="outline">Salvează alegerile</button></div>';
    document.body.appendChild(box);
    var prefs = document.getElementById('cookiePrefs');
    var personalize = document.getElementById('cookiePersonalize');
    function finish(analytics, ads) {
      saveConsent(analytics, ads);
      box.remove();
      applyConsent({ analytics: analytics, ads: ads });
    }
    personalize.addEventListener('click', function () {
      var open = prefs.hidden;
      prefs.hidden = !open;
      personalize.setAttribute('aria-expanded', String(open));
      if (open) document.getElementById('consentAnalytics').focus();
    });
    box.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      if (!prefs.hidden) { // întâi închidem detaliile
        prefs.hidden = true;
        personalize.setAttribute('aria-expanded', 'false');
        personalize.focus();
      } else if (current) box.remove(); // redeschis din Setări: se poate închide fără schimbare
    });
    document.getElementById('cookieAcceptAll').addEventListener('click', function () { finish(true, true); });
    document.getElementById('cookieRefuseAll').addEventListener('click', function () { finish(false, false); });
    document.getElementById('cookieSave').addEventListener('click', function () {
      finish(document.getElementById('consentAnalytics').checked,
             document.getElementById('consentAds').checked);
    });
    if (expanded) document.getElementById('cookieRefuseAll').focus();
  }

  /* --- Distribuire: linkuri simple, fără scripturi de urmărire --- */
  function initShare() {
    document.querySelectorAll('[data-copy-link]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var url = btn.getAttribute('data-copy-link') || location.href;
        var done = function () {
          var old = btn.textContent;
          btn.textContent = 'Link copiat ✓';
          setTimeout(function () { btn.textContent = old; }, 2200);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(done, function () { fallbackCopy(url); done(); });
        } else { fallbackCopy(url); done(); }
      });
    });
    function fallbackCopy(text) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      ta.remove();
    }
    document.querySelectorAll('[data-native-share]').forEach(function (btn) {
      if (!navigator.share) return; // rămâne ascuns unde nu e disponibil
      btn.hidden = false;
      btn.addEventListener('click', function () {
        navigator.share({
          title: btn.getAttribute('data-share-title') || document.title,
          url: btn.getAttribute('data-native-share') || location.href
        }).catch(function () {});
      });
    });
  }

  /* --- Urmărește Info24: butoane sociale doar cu linkuri reale completate --- */
  function initSocial() {
    var labels = { facebook: 'Facebook', tiktok: 'TikTok', instagram: 'Instagram', whatsapp: 'Canal WhatsApp' };
    document.querySelectorAll('[data-social-links]').forEach(function (box) {
      var any = false;
      Object.keys(labels).forEach(function (key) {
        var url = (SOCIAL_LINKS[key] || '').trim();
        if (!/^https:\/\//.test(url)) return;
        var a = document.createElement('a');
        a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.className = 'social-btn';
        a.textContent = labels[key];
        a.setAttribute('aria-label', 'Info24 pe ' + labels[key]);
        box.appendChild(a); any = true;
      });
      box.hidden = !any;
    });
  }

  /* --- Notificări Breaking + adăugare pe ecranul principal (homepage) --- */
  var installPrompt = null;
  window.addEventListener('beforeinstallprompt', function (ev) {
    ev.preventDefault(); installPrompt = ev;
  });
  function initFollow() {
    var notifyBtn = document.getElementById('followNotify');
    var hint = document.getElementById('followHint');
    function say(text) { if (hint) { hint.textContent = text; hint.hidden = !text; } }
    function refreshNotify() {
      if (!notifyBtn) return;
      if (!('Notification' in window)) {
        notifyBtn.textContent = 'Notificări indisponibile în acest browser';
        notifyBtn.disabled = true;
      } else if (Notification.permission === 'granted') {
        notifyBtn.textContent = 'Notificări Breaking active ✓';
        notifyBtn.disabled = true;
      } else if (Notification.permission === 'denied') {
        notifyBtn.textContent = 'Notificări blocate din browser';
        say('Le poți debloca din setările browserului, la permisiunea „Notificări” pentru acest site.');
      }
    }
    if (notifyBtn) {
      refreshNotify();
      notifyBtn.addEventListener('click', function () {
        if (!('Notification' in window)) return;
        Notification.requestPermission().then(function (p) {
          try { localStorage.setItem('info24:notifications', JSON.stringify(p === 'granted')); } catch (e) {}
          if (p === 'granted' && 'serviceWorker' in navigator) {
            navigator.serviceWorker.ready.then(function (reg) {
              if (reg.periodicSync) reg.periodicSync.register('info24-breaking', { minInterval: 30 * 60 * 1000 }).catch(function () {});
            }).catch(function () {});
            say('Gata: primești Breaking News silențios, fără sunet. Le oprești oricând din setările browserului.');
          }
          refreshNotify();
        }).catch(function () { say('Notificările nu pot fi activate acum.'); });
      });
    }
    var installBtn = document.getElementById('followInstall');
    if (installBtn) {
      var standalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
      if (standalone) {
        installBtn.textContent = 'Info24 e pe ecranul principal ✓';
        installBtn.disabled = true;
      }
      installBtn.addEventListener('click', function () {
        if (installPrompt) {
          installPrompt.prompt();
          installPrompt.userChoice.then(function () { installPrompt = null; }).catch(function () {});
        } else {
          say('Pe Android (Chrome): meniul ⋮ din dreapta sus → „Adaugă pe ecranul principal”. ' +
              'Pe iPhone (Safari): butonul Distribuie → „Adăugați la ecranul principal”.');
        }
      });
    }
  }

  function init() {
    initShare(); initSocial(); initFollow();
    document.querySelectorAll('[data-cookie-settings]').forEach(function (el) {
      el.addEventListener('click', function (ev) { ev.preventDefault(); banner(true); });
    });
    var choice = readConsent();
    if (choice && !choice.legacy) applyConsent(choice);
    else banner(); // prima vizită, alegere expirată sau format vechi: întrebăm (din nou)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
