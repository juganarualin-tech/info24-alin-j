# INFO24 2.0 — Creat de Alin J.

**PORTALUL TĂU DE INFORMAȚII – Creat de Alin J.**

## Actualizare serviciu existent (recomandat)

1. Dezarhivează arhiva. Accesează https://github.com/juganarualin-tech/info24-alin-j .
2. În tabul Code, alege **Add file → Upload files**. Încarcă fișierele și directoarele din arhivă (nu arhiva), păstrând căile. `main.py` trebuie să fie în rădăcină, `static/app.js` în `static/` etc. Poți încărca toate fișierele, inclusiv cele neschimbate; fișierele cu același nume și cale sunt actualizate.
3. La Commit changes: `INFO24 2.0 - Creat de Alin J.`. Commit în `main`. Nu șterge repository-ul și nu crea alt serviciu Render.
4. În serviciul Render existent `info24`, urmărește Deploys. Dacă Auto-Deploy este activ, commit-ul poate declanșa publicarea; altfel selectează **Manual Deploy → Deploy latest commit**. Nu schimba comenzile de build/start sau planul.
5. După Live, accesează https://info24.onrender.com/ și reîncarcă pagina (Ctrl+F5). În antet trebuie să apară 2.0. Endpoint: `/api/health` trebuie să returneze `version: 2.0`.

## Ce este nou

- Toate cele 22 de secțiuni, favoritele și preferințele locale păstrate. Antet rafinat, etichetă 2.0, ceas București cu secunde, efecte discrete, ilustrații marcate distinct. Știrile și BNR se afișează independent de încărcarea meteo.
- Vreme: Open-Meteo principal, MET Norway Locationforecast rezervă, apoi încercare directă Open-Meteo din browser. Datele MET sunt prognoze eșantionate; valorile nefurnizate sunt marcate cu —. Cache server 30 min, date vechi marcate. Dacă toate eșuează, link ANM. Windy integrat la cerere. Open-Meteo gratuit doar pentru utilizare necomercială în limitele furnizorului. MET Norway trebuie să respecte termenii și cerințele de identificare/cache; dacă schimbi domeniul actualizează User-Agent în `main.py`.
- Știri: Google News RSS, titluri/sursă/oră/link. Fluxuri directe Digi24 și HotNews configurabile pentru Acasă, România și Presa zilei (plus Digi24 Politică), dezactivate implicit până la verificarea drepturilor. Deduplicare și reziliență la o sursă indisponibilă. Nu se extrag articolele complete și nu se ocolesc paywall-uri.
- Imagini și fragmente RSS de maximum 200 caractere numai pentru sursele autorizate din `RSS_MEDIA_SOURCES`. Pentru restul, ilustrații INFO24. Nu se garantează disponibilitatea fotografiilor. Nu este suficient ca un flux să fie public pentru a republica fotografiile; verifică drepturile de utilizare și condițiile fiecărei surse.
- Traducerea la cerere a titlurilor din Internațional prin link Google Translate; nu traducere automată a articolelor. Radio: link spre playerul oficial Radio România Actualități și lista SRR, nu retransmisie proprie.
- Sport: meciuri de fotbal din competițiile acoperite de football-data.org, dacă este configurată cheia. Scorurile pot fi întârziate; nu se garantează Liga 1 ori tenis/F1. Burse: trei exemple de acțiuni SUA (AAPL, MSFT, NVDA) prin Twelve Data, dacă planul permite afișarea publică. Crypto și BNR rămân.
- Rezumat AI generativ opțional; fără cheie afișează selecție automată de titluri. Notificări doar cât timp pagina este deschisă. Trending este ordinea fluxului, nu popularitate măsurată. Breaking este căutare de titluri recente, nu alertă oficială.

## Variabile Render (toate opționale)

Configurează numai în serviciul Render → Environment. Nu publica secretele pe GitHub.

| KEY | VALUE |
| --- | --- |
| `DIRECT_RSS` | `1` numai după ce confirmi dreptul de integrare a fluxurilor directe |
| `RSS_MEDIA_SOURCES` | nume exacte ale publicațiilor autorizate, separate prin virgulă; implicit gol |
| `FOOTBALL_DATA_TOKEN` | token obținut de la https://www.football-data.org/ (plan și drepturi potrivite) |
| `TWELVE_DATA_API_KEY` | cheie de la https://twelvedata.com/ cu drepturi de afișare publică |
| `OPENAI_API_KEY` | cheie opțională pentru sinteză AI (poate implica costuri) |
| `OPENAI_MODEL` | model disponibil contului, implicit `gpt-4.1-mini` |

## Instalare nouă sau locală

Python 3.12 recomandat. `pip install -r requirements.txt`, apoi `uvicorn main:app --host 0.0.0.0 --port 8000`. Local: http://127.0.0.1:8000. Pe Render: runtime Python, branch main, Root Directory gol, Build Command `pip install -r requirements.txt`, Start Command `uvicorn main:app --host 0.0.0.0 --port $PORT`. Health check `/api/health`. Free poate intra în repaus la inactivitate. Documentație https://render.com/docs/free și https://render.com/docs/deploys.

## Verificare

`python -m unittest discover -s tests -v`. Testele folosesc răspunsuri simulate, fără acces live la furnizori. `node --check static/app.js` și `node --check static/sw.js`. Verifică live în Render după publicare; furnizorii externi pot impune limite, blocări ori modificări de API. Nu sunt fabricate date de rezervă.
