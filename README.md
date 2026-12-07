# INFO24 — Creat de Alin J.

**PORTALUL TĂU DE INFORMAȚII – Creat de Alin J.**

Portal web responsive în limba română, cu 22 de secțiuni, FastAPI + JavaScript/CSS fără framework de frontend. Nu necesită Node.js pentru instalare sau compilare.

## Publicare pe GitHub și Render

1. Dezarhivează ZIP-ul. Creează un repository nou pe https://github.com/new, de exemplu `info24-alin-j`.
2. În repository selectează **Add file → Upload files** și încarcă toate fișierele și directoarele din arhivă, păstrând structura. `main.py`, `requirements.txt` și `render.yaml` trebuie să fie în rădăcina repository-ului (nu într-un director suplimentar). Apasă **Commit changes**. Alternativ folosește Git în directorul proiectului.
3. Intră pe https://dashboard.render.com/ și conectează contul GitHub. Alege **New → Blueprint**, selectează repository-ul și aplică fișierul `render.yaml`. Alternativ alege **New → Web Service** și completează manual:

   - Name: `info24-alin-j` (sau alt nume disponibil)
   - Runtime: Python
   - Branch: `main` (sau ramura folosită de tine)
   - Root Directory: gol
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - Instance Type: Free (dacă este disponibil pentru contul tău)
   - Health Check Path: `/api/health`
   - Environment: `PYTHON_VERSION=3.12.11`

4. Apasă Deploy. După deploy, Render îți va arăta adresa reală `onrender.com`. Verifică jurnalul de deploy și deschide site-ul.
5. Modificările trimise ulterior în ramura conectată pot declanșa redeploy automat, dacă este activat.

Planul Free poate suspenda serviciul după 15 minute fără trafic; prima accesare după suspendare poate fi mai lentă. Nu este necesar un serviciu de ping artificial. Documentație: https://render.com/docs/deploy-fastapi și https://render.com/docs/free.

## Rulare locală

Python 3.12 recomandat.

```bash
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Deschide http://127.0.0.1:8000. Pentru verificare API: http://127.0.0.1:8000/api/health.

## Funcții și surse

- 22 de taburi: Acasă, Breaking News, România, Internațional, Sport, Vremea, Politică, Economie, Curs valutar, Burse & Crypto, Trafic București, Tehnologie, Sănătate, Entertainment, Știință, Mediu, Alerte, Presa zilei, Trending, București, Rezumat AI, Favorite.
- Google News RSS, ediția RO: titluri, publicații, date și linkuri către articol prin Google News. Fluxuri pe categorii și căutare. Nu este un API oficial garantat; categoriile sunt căutări euristice, pot avea rezultate nerelevante. Nu se copiază articole complete. Imaginile RSS sunt afișate numai când sunt disponibile, altfel sunt utilizate simboluri grafice. Verifică drepturile de reutilizare ale publicațiilor înainte de a publica comercial.
- Open-Meteo: prognoză de 7 zile și condiții curente pentru București. API gratuit pentru uz necomercial, cu condițiile furnizorului: https://open-meteo.com/en/docs.
- BNR: https://curs.bnr.ro/nbrfxrates.xml (data ultimei publicări, inclusiv multiplicatorul valutar).
- CoinGecko: cotații pentru BTC, ETH, SOL, XRP; accesul public fără cheie depinde de limitele furnizorului. Bursele sunt acoperite prin știri și link spre BVB, nu cotații live de indici.
- USGS: catalog regional de cutremure din ultimele 7 zile, fără garanție de exhaustivitate. Nu este sistem de avertizare în timp real.
- Trafic: articole și linkuri oficiale, nu hartă live. Sport: articole, nu un serviciu dedicat de scoruri live. Breaking: titluri de maximum 24 de ore găsite prin cuvinte-cheie, nu confirmare independentă a unei urgențe. Trending: ordinea fluxului Google, nu măsurători proprii ale popularității.
- Notificări opționale de browser pentru titluri noi cât timp pagina este deschisă și browserul permite; nu sunt notificări push cu aplicația închisă. Actualizare la 5 minute pentru pagina deschisă; cache server 5–30 minute în funcție de sursă. Dacă o sursă e indisponibilă, se afișează cache marcat sau eroare. Nu se inventează date.
- Favorite, temă, preferințe: localStorage, fără cont sau sincronizare. Citire vocală a titlurilor dacă browserul are voce compatibilă. PWA instalabilă în browserele compatibile; offline este disponibilă interfața, nu datele live.
- Internațional folosește presa în română, nu traducere automată a articolelor.

## Rezumat AI (opțional)

Fără cheie API, tabul oferă o selecție automată de titluri, etichetată ca atare. Pentru sinteză generativă, setează în **Render → Environment** variabila secretă `OPENAI_API_KEY`, opțional `OPENAI_MODEL` (implicit `gpt-4.1-mini`). Nu pune cheia în GitHub sau în JavaScript. API-ul este facturat separat și poate genera costuri în funcție de trafic; configurează limite de utilizare. Rezumatul se bazează doar pe titluri, nu pe textul complet, și este cache-uit 15 minute pe proces. În caz de eroare, aplicația revine la selecția non-AI.

## Verificări

```bash
python -m unittest discover -s tests -v
```

Testele nu depind de internet, folosesc răspunsuri RSS/API controlate. Verifică în producție că toate sursele externe răspund și respectă condițiile lor de utilizare. Schimbă brandingul în `static/index.html`, stilul în `static/style.css`, categoriile în `main.py` și `static/app.js`.
