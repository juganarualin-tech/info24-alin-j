# Info24 — conformitate legală (checklist)

> Pregătire generală de conformitate, nu consultanță juridică și nu o garanție.
> Paginile și setările de mai jos reduc riscurile, dar niciun site nu devine
> „100% legal" doar prin pagini: contează și ce se întâmplă în practică
> (surse, reclame, venituri declarate). Pentru situații concrete, un avocat /
> contabil român poate confirma în 30 de minute ce se aplică.

Ultima actualizare: 16 decembrie 2026 (v3.2)

## ✅ Făcut pe site

- **Identificarea operatorului**: „Info24 este administrat de Juganaru Alin,
  persoană fizică, România" + email de contact, în Despre, Contact, Termeni și
  Confidențialitate. Fără adresă de domiciliu / CNP publicate.
- **Pagini legale** (linkate în subsolul tuturor paginilor + sitemap):
  Despre noi, Contact, Politica editorială (agregare, selectarea surselor,
  corecturi, drept la replică, separare editorial/publicitate),
  Drepturi de autor (credit foto, procedură de sesizare/takedown),
  Publicitate (marcare reclame, articole sponsorizate, divulgare afiliere,
  `rel="sponsored"`), Politica de confidențialitate (operator, scopuri +
  temeiuri, destinatari Render/GitHub/Google, transferuri, retenție, drepturi,
  plângere ANSPDCP cu link, minori, decizii automate), Termeni și condiții,
  Politica de cookies (tabel nume/furnizor/scop/durată), Accesibilitate.
- **Consimțământ cookies granular** (`static/monetizare.js`): Accept toate /
  Refuz toate la fel de vizibile, comutatoare separate Analytics / AdSense,
  nimic prebifat, niciun script Google înainte de acord, alegerea păstrată
  local cu data exprimării, re-cerută după 12 luni, retragere oricând din
  „Setări cookies". Aliniat cu Legea 506/2004 + GDPR (și cu cerințele noi
  privind bannerul, aplicabile din 2026/2027).
- **Atribuire pe carduri**: fiecare știre afișează sursa, credit „Foto: sursa"
  (sau autor + licență Wikimedia pentru ilustrații) și link către original,
  cu `rel="noopener noreferrer"` pe linkurile externe.
- **Accesibilitate**: link „Sari la conținut", focus vizibil, etichete ARIA pe
  butoanele cu pictograme, text alternativ, structură de titluri.
- **Tehnic**: `static/.well-known/security.txt`, robots.txt, sitemap.xml.
- **ANPC / SAL**: Info24 nu vinde produse/servicii către consumatori, deci
  pictograma SAL și linkul ANPC obligatorii pentru comercianți nu se aplică
  acum. Platforma europeană ODR/SOL s-a închis la 20 iulie 2025 — nu o linka.
  Dacă site-ul începe să vândă direct către consumatori, adaugă pictograma
  SAL actualizată (link spre reclamatiisal.anpc.ro) + link ANPC pe prima pagină.
- **Headere de securitate**: site-ul e static pe Render; configurația din
  dashboard nu e în repo, deci nu s-a adăugat `render.yaml` cu headere (ar
  putea intra în conflict cu setările existente). Dacă se adaugă vreodată,
  testează că nu blochează fotografiile publicațiilor și viitoarele reclame;
  nu pune un CSP strict fără testare.

## ⏳ Rămâne doar la Alin / la activare

1. **Domeniu propriu** (ex. info24.ro, ~12 € + TVA/an) + conectare în Render;
   apoi actualizate canonical/sitemap/robots/security.txt.
2. **Când încep veniturile** (AdSense/afiliere/publicitate directă):
   - formă juridică (PFA/SRL) sau declararea veniturilor conform legii,
     cu ajutorul unui contabil;
   - completarea datelor de identificare pe site: sediu, CUI, nr. Registrul
     Comerțului (Legea 365/2002 privind comerțul electronic cere identificare
     completă a furnizorului; pentru persoană fizică fără activitate
     comercială am publicat ce se poate publica fără adresa de domiciliu);
   - facturare / e-Factura după caz.
3. **Cont AdSense** pe numele lui → ID în `static/monetizare.js` + `ads.txt`
   (linia exactă în MONETIZARE.md) + activarea mesajului GDPR certificat din
   AdSense (Privacy & messaging) pentru vizitatorii din SEE + Analytics /
   Search Console. La activare, verifică din nou tabelul de cookies față de
   ce setează efectiv Google.
4. **Numele „Info24"**: verifică dacă există mărci înregistrate similare
   (OSIM / EUIPO) înainte de a investi în brand; numele e descriptiv și pot
   exista alte publicații cu nume apropiate.
5. **Risc rezidual de drepturi de autor**: titlurile scurte + link + credit
   foto sunt practica obișnuită de agregare, dar fotografiile preluate prin
   RSS rămân ale publicațiilor. Mitigare deja făcută: credit vizibil, link la
   original, procedură rapidă de sesizare/eliminare. Dacă o publicație cere
   eliminarea, se elimină prompt.
6. **Trafic valid**: niciodată vizite/clickuri false pe reclame (inclusiv cu
   IP-uri diferite) — risc de închidere definitivă a contului AdSense.

## De verificat periodic

- Data „Ultima actualizare" pe paginile legale, la fiecare schimbare.
- `security.txt`: reînnoiește data de expirare înainte de 16 decembrie 2027.
- Tabelul de cookies după activarea Analytics/AdSense.
- Sursele agregate: scoate sursele care publică repetat falsuri sau cer asta.
