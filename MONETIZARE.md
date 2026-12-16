# Info24 — monetizare: ce s-a făcut și ce mai ai de făcut tu, Alin

Pregătit gratuit la 16 decembrie 2026. **Nu s-a cumpărat nimic și nu s-a creat
niciun cont pe numele tău.** Aprobarea AdSense nu este garantată de nimeni —
Google decide după verificare — dar site-ul are acum tot ce se poate pregăti
dinainte, fără bani.

## Ce este deja făcut pe site (gratuit)

- Pagini de încredere, legate din subsolul fiecărei pagini: **Despre noi,
  Contact, Politica de confidențialitate, Termeni și condiții, Politica de
  cookies**. Emailul de contact afișat este `juganaru.alin@gmail.com` — spune
  dacă vrei altul și îl schimbăm.
- **6 ghiduri originale** („Ghiduri Info24”), conținut propriu, plus pagină de
  index pentru ele. Asta contează la AdSense: site-ul nu mai e doar titluri
  preluate, are și conținut propriu, substanțial.
- **Banner de consimțământ cookies** (Accept / Refuz). Niciun script de
  reclame sau măsurare nu pornește înainte de acordul vizitatorului.
  Alegerea se poate schimba din „Setări cookies”, în subsol.
- **Spații de publicitate pregătite** (sus, în pagină, înainte de subsol),
  marcate „Publicitate”, dar **ascunse** cât timp nu există ID AdSense, ca
  site-ul să arate curat la verificare.
- Fișierul `static/monetizare.js` cu configurarea goală, gata de completat:
  `ADSENSE_CLIENT_ID`, `GA_MEASUREMENT_ID`, `ADSENSE_SLOTS`.
- SEO de bază: descrieri, canonical, OpenGraph/Twitter, date structurate
  (JSON-LD), `robots.txt`, `sitemap.xml`.

## Pașii tăi, în ordine

### 1. Domeniu propriu — singurul pas cu bani (~12 € + TVA / an pentru .ro)
AdSense acceptă greu subdomenii gratuite de tip `info24.onrender.com`.
Cumpără un domeniu al tău (de exemplu `info24.ro`, dacă e liber, sau o
variantă apropiată) de la un registrar .ro. Apoi:
- în Render, la serviciul static `info24`: **Settings → Custom Domains**,
  adaugă domeniul și urmează instrucțiunile DNS afișate acolo;
- după conectare, trebuie actualizate adresele din `sitemap.xml`,
  `robots.txt`, canonical/OG din pagini (acum indică spre
  `https://info24.onrender.com`) — cere-i lui Muse, e o modificare mică.

### 2. Cont Google AdSense (gratuit, pe identitatea ta)
- Intră pe `adsense.google.com` cu contul tău Google și înscrie site-ul
  (domeniul propriu de la pasul 1).
- Google îți dă un **ID de publisher** de forma `ca-pub-XXXXXXXXXXXXXXXX`.
- Verificarea site-ului se poate face prin fișierul `ads.txt` (pasul 3) sau
  prin codul dat de Google — nu trebuie să aștepți trafic mare ca să aplici,
  dar conținutul original și paginile legale ajută la aprobare.

### 3. Activarea pe site (o face Muse, după ce ai ID-ul)
În `static/monetizare.js` se completează:
```js
const ADSENSE_CLIENT_ID = "ca-pub-XXXXXXXXXXXXXXXX"; // ID-ul tău real
```
Și se creează fișierul `static/ads.txt` cu **exact** această linie
(înlocuiești X-urile cu cifrele tale):
```
google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
```
Opțional, pentru reclame în spațiile pregătite (nu doar automate): în AdSense
creezi 3 unități de reclamă responsive și pui ID-urile lor în
`ADSENSE_SLOTS = { top: "...", feed: "...", footer: "..." }`.
Fără ele funcționează reclamele automate (Auto Ads), dacă le activezi în
contul AdSense.

**Important (consimțământ, UE):** bannerul actual este unul simplu, pregătit
de noi. Pentru vizitatori din UE, Google cere un instrument de consimțământ
certificat — activează în AdSense, la **Confidențialitate și mesaje
(Privacy & messaging)**, mesajul GDPR oferit gratuit de Google. Asta e
varianta corectă și acceptată oficial.

### 4. Google Analytics + Search Console (gratuit)
- Analytics (`analytics.google.com`): creezi o proprietate pentru domeniu,
  primești un ID `G-XXXXXXXXXX`, îl punem în `GA_MEASUREMENT_ID` din
  `static/monetizare.js`. Pornește doar după consimțământ.
- Search Console (`search.google.com/search-console`): adaugi domeniul,
  verifici proprietatea (prin DNS sau fișier) și trimiți `sitemap.xml`.
  De acolo vezi ce caută lumea și cum apare Info24 în Google.

### 5. Afiliere Profitshare (pornit 2026-12-16)
Cont Profitshare activ (login juganaru.alin@gmail.com, parola în Secure Vault).
Stare programe: **Libris aprobat** — link https://l.profitshare.ro/l/18100101,
card mic clickabil publicat în secțiunea „Oferte” de pe homepage (v3.6, cu
eticheta „Publicitate” + disclosure, `rel="sponsored"`). **eMAG și Fashion
Days: cereri trimise 2026-12-16, în așteptarea aprobării manuale** — cardurile
lor se adaugă în aceeași secțiune DOAR după aprobare (structură + instrucțiuni
în comentariul HTML din `static/index.html`). Elefant nu mai e în Profitshare.
Site-ul Info24 e validat prin meta `profitshareid` în `<head>`; mediul e „în
curs de aprobare” — după aprobare se pot genera widgeturi cu produse.
Nu pune linkuri de afiliere deghizate în știri.

## Cât se poate câștiga, realist

Reclamele plătesc pentru **trafic**, nu pentru simpla lor prezență. Pentru un
site de știri cu public din România, un reper orientativ este
**2–8 lei la 1.000 de pagini văzute**:
- 10.000 pagini/lună → ~20–80 lei/lună
- 100.000 pagini/lună → ~200–800 lei/lună
- 1.000.000 pagini/lună → ~2.000–8.000 lei/lună

Google plătește după atingerea pragului minim din cont (nu lunar garantat).
Cheia este traficul zilnic: pagină Facebook, TikTok, canal WhatsApp/Telegram,
notificările Breaking deja existente și ghiduri noi, originale, în timp.
Când venitul devine constant, se declară fiscal (PFA sau SRL) — discută cu un
contabil înainte de prima încasare importantă.

## Ce să NU faci
- Nu apăsa niciodată pe propriile reclame și nu ruga pe nimeni s-o facă —
  Google închide contul definitiv pentru asta.
- Nu cumpăra trafic și nu pune reclame pop-under agresive (Monetag, Adsterra
  etc.) — distrug încrederea și pot bloca aprobarea AdSense.
- Nu copia articole întregi de la alte publicații; titluri cu link la sursă
  plus conținut propriu este formula corectă.

## Linkuri sociale „Urmărește Info24” (după ce creezi conturile)

Pe site există deja secțiunea **Urmărește Info24** (homepage) și spațiu în
subsolul paginilor. Butoanele Facebook / TikTok / Instagram / Canal WhatsApp
apar **numai după** ce linkurile reale sunt completate — acum sunt goale,
deci nu se vede niciun buton social și nu trimitem vizitatorii la paginile
altora cu nume asemănător.

Când ai conturile create, în `static/monetizare.js`, la `SOCIAL_LINKS`,
se lipește câte un link complet (cu `https://`) pentru fiecare:

```js
const SOCIAL_LINKS = {
  facebook: "https://www.facebook.com/ADRESA-PAGINII-TALE",
  tiktok: "https://www.tiktok.com/@HANDLE-UL-TAU",
  instagram: "https://www.instagram.com/HANDLE-UL-TAU",
  whatsapp: "https://whatsapp.com/channel/CODUL-CANALULUI-TAU"
};
```

Poți completa doar unele dintre ele; cele rămase goale nu apar. Cere-i lui
Muse să le pună și să publice — e o modificare de un minut. Până atunci,
secțiunea arată ce funcționează deja: **notificările Breaking**,
**adăugarea pe ecranul principal** și **distribuirea** (Facebook, WhatsApp,
copiere link) pe homepage și pe fiecare ghid.
