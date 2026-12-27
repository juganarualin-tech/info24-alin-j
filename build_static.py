#!/usr/bin/env python3
"""INFO24 static build: preia știrile și datele publice și le scrie ca JSON
în static/data/, în același format {data, updated, stale} pe care îl
aștepta frontend-ul de la vechile endpoint-uri /api/... .

Doar biblioteca standard. Rulat manual de GitHub Actions (workflow_dispatch)
și de Render la build. O sursă picată nu oprește build-ul: fișierul vechi
rămâne pe loc.
"""
import hashlib
import html
import json
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "static" / "data"

FEEDS = {
    'home': '', 'breaking': '(sabotaj OR cutremur OR "RO-ALERT" OR explozie OR incendiu OR "a murit" OR virus OR epidemie) România when:2d',
    'romania': 'România when:3d', 'international': '(internațional OR Europa OR mondial) when:3d',
    'sport': '(sport OR fotbal OR tenis OR Formula 1) when:3d', 'politics': '(politică OR guvern OR parlament) România when:3d',
    'economy': '(economie OR inflație OR salarii OR pensii) România when:3d',
    'markets': '(bursă OR Bitcoin OR piețe financiare) when:3d',
    'tech': '(tehnologie OR inteligență artificială OR gadgeturi) when:5d', 'health': '(sănătate OR medicină OR cercetare medicală) when:5d',
    'entertainment': '(filme OR muzică OR vedete OR cinema) when:5d', 'science': '(știință OR cercetare OR spațiu OR NASA) when:7d',
    'environment': '(mediu OR climă OR poluare OR natură) when:5d', 'alerts': '(alertă meteo OR cutremur OR RO-ALERT OR ISU) România when:2d',
    'press': '(site:digi24.ro OR site:hotnews.ro OR site:agerpres.ro OR site:stirileprotv.ro OR site:g4media.ro OR site:mediafax.ro OR site:ziare.com) when:1d',
    'trending': '', 'bucharest': '(București OR "Primăria Capitalei" OR STB OR Metrorex) when:3d',
}
DIRECT_FEEDS = {
    'home': [('Digi24', 'https://www.digi24.ro/rss'), ('HotNews', 'https://hotnews.ro/feed'),
             ('Ziare.com', 'https://ziare.com/rss/actualitate.xml'),
             ('Mediafax', 'https://www.mediafax.ro/feed'),
             ('Libertatea', 'https://www.libertatea.ro/feed'), ('Adevărul', 'https://adevarul.ro/rss')],
    'breaking': [('Digi24', 'https://www.digi24.ro/rss'), ('HotNews', 'https://hotnews.ro/feed'),
                 ('Ziare.com', 'https://ziare.com/rss/breaking_news.xml'),
                 ('Mediafax', 'https://www.mediafax.ro/feed')],
    'romania': [('Digi24', 'https://www.digi24.ro/rss'), ('HotNews', 'https://hotnews.ro/feed'),
                ('Ziare.com', 'https://ziare.com/rss/actualitate.xml'),
                ('Mediafax', 'https://www.mediafax.ro/feed'),
                ('Libertatea', 'https://www.libertatea.ro/feed')],
    'sport': [('Digi Sport', 'https://www.digisport.ro/rss'), ('Sport.ro', 'https://www.sport.ro/rss'),
              ('GSP', 'https://www.gsp.ro/rss'), ('ProSport', 'https://www.prosport.ro/rss')],
    'politics': [('Digi24', 'https://www.digi24.ro/rss/stiri/actualitate/politica'),
                 ('HotNews', 'https://hotnews.ro/feed'), ('Mediafax', 'https://www.mediafax.ro/feed'),
                 ('Ziare.com', 'https://ziare.com/rss/actualitate.xml'), ('Libertatea', 'https://www.libertatea.ro/feed'),
                 ('Adevărul', 'https://adevarul.ro/rss')],
    'economy': [('HotNews', 'https://hotnews.ro/c/economie/feed'), ('Ziare.com', 'https://ziare.com/rss/business.xml'), ('Digi24', 'https://www.digi24.ro/rss/stiri/economie')],
    'markets': [('HotNews', 'https://hotnews.ro/c/economie/feed'), ('Ziare.com', 'https://ziare.com/rss/business.xml'),
                ('Digi24', 'https://www.digi24.ro/rss/stiri/economie'), ('Mediafax', 'https://www.mediafax.ro/feed')],
    'tech': [('HotNews', 'https://hotnews.ro/feed'), ('Digi24', 'https://www.digi24.ro/rss/stiri/sci-tech'),
             ('Mediafax', 'https://www.mediafax.ro/feed'), ('Ziare.com', 'https://ziare.com/rss/actualitate.xml'),
             ('Libertatea', 'https://www.libertatea.ro/feed'), ('Adevărul', 'https://adevarul.ro/rss')],
    'health': [('Digi24', 'https://www.digi24.ro/rss/stiri/actualitate/sanatate'),
               ('HotNews', 'https://hotnews.ro/feed'), ('Mediafax', 'https://www.mediafax.ro/feed'),
               ('Libertatea', 'https://www.libertatea.ro/feed'), ('Adevărul', 'https://adevarul.ro/rss')],
    'entertainment': [('Libertatea', 'https://www.libertatea.ro/feed'),
                      ('Digi24', 'https://www.digi24.ro/rss/stiri/actualitate/magazin'),
                      ('Mediafax', 'https://www.mediafax.ro/feed'), ('Adevărul', 'https://adevarul.ro/rss')],
    'science': [('Digi24', 'https://www.digi24.ro/rss/stiri/sci-tech'), ('HotNews', 'https://hotnews.ro/feed'),
                ('Mediafax', 'https://www.mediafax.ro/feed'), ('Libertatea', 'https://www.libertatea.ro/feed'),
                ('Adevărul', 'https://adevarul.ro/rss')],
    'environment': [('HotNews', 'https://hotnews.ro/feed'), ('Digi24', 'https://www.digi24.ro/rss'),
                    ('Mediafax', 'https://www.mediafax.ro/feed'), ('Ziare.com', 'https://ziare.com/rss/actualitate.xml'),
                    ('Libertatea', 'https://www.libertatea.ro/feed'), ('Adevărul', 'https://adevarul.ro/rss')],
    'alerts': [('Digi24', 'https://www.digi24.ro/rss'), ('HotNews', 'https://hotnews.ro/feed'),
               ('Mediafax', 'https://www.mediafax.ro/feed'), ('Ziare.com', 'https://ziare.com/rss/breaking_news.xml'),
               ('Libertatea', 'https://www.libertatea.ro/feed'), ('Adevărul', 'https://adevarul.ro/rss')],
    'press': [('Digi24', 'https://www.digi24.ro/rss'), ('HotNews', 'https://hotnews.ro/feed'),
              ('Ziare.com', 'https://ziare.com/rss/actualitate.xml'),
              ('Mediafax', 'https://www.mediafax.ro/feed')],
    'trending': [('Libertatea', 'https://www.libertatea.ro/feed'), ('Digi24', 'https://www.digi24.ro/rss')],
    'international': [('Digi24', 'https://www.digi24.ro/rss/stiri/externe'),
                      ('HotNews', 'https://hotnews.ro/feed'),
                      ('Mediafax', 'https://www.mediafax.ro/feed'),
                      ('Ziare.com', 'https://ziare.com/rss/actualitate.xml'),
                      ('Libertatea', 'https://www.libertatea.ro/feed'),
                      ('Adevărul', 'https://adevarul.ro/rss')],
    'bucharest': [('Digi24', 'https://www.digi24.ro/rss'), ('HotNews', 'https://hotnews.ro/feed'),
                  ('Ziare.com', 'https://ziare.com/rss/actualitate.xml'),
                  ('Mediafax', 'https://www.mediafax.ro/feed'),
                  ('Libertatea', 'https://www.libertatea.ro/feed'),
                  ('Adevărul', 'https://adevarul.ro/rss')],
}


def now():
    return datetime.now(timezone.utc).isoformat()


def safe_url(value):
    value = (value or '').strip()
    try:
        p = urlparse(value)
        return value if p.scheme in ('https', 'http') and p.netloc and not p.username and not p.password else ''
    except ValueError:
        return ''


def clean(value):
    return ' '.join(html.unescape(re.sub(r'<[^>]+>', ' ', value or '')).split())


def norm(value):
    return re.sub(r'[^\w]+', ' ', value.lower()).strip()


def fetch(url, params=None, headers=None):
    if params:
        url += '?' + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={
        'User-Agent': 'INFO24/3.0 RSS reader', **(headers or {})})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                data = r.read(5_000_001)
            break
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503) or attempt == 2:
                raise
            time.sleep(3 * (attempt + 1))
    if len(data) > 5_000_000:
        raise ValueError('Response too large')
    return data


def parse_feed(xml, default_source=None):
    root = ET.fromstring(xml)
    items, seen = [], set()
    for node in root.findall('.//item'):
        title = clean(node.findtext('title'))
        link = safe_url(node.findtext('link'))
        source = clean(node.findtext('source')) or default_source or 'Flux RSS'
        source = {'HotNews.ro': 'HotNews', 'www.mediafax.ro': 'Mediafax',
                  'ziare.com': 'Ziare.com'}.get(source, source)
        if title.endswith(' - ' + source):
            title = title[:-len(source) - 3]
        key = norm(title)
        if not title or not link or key in seen:
            continue
        seen.add(key)
        try:
            date = parsedate_to_datetime(node.findtext('pubDate') or '')
            if date.tzinfo is None:
                date = date.replace(tzinfo=timezone.utc)
            published = date.astimezone(timezone.utc).isoformat()
        except (ValueError, TypeError, OverflowError):
            published = None
        image = ''
        for child in node.iter():
            tag = child.tag.split('}')[-1]
            if tag in ('thumbnail', 'content', 'enclosure') and (
                    tag == 'thumbnail' or child.get('medium') == 'image'
                    or child.get('type', '').startswith('image/')):
                image = safe_url(child.get('url'))
                if image:
                    break
        description = node.findtext('description') or ''
        if not image and default_source:
            for child in node.iter():
                if child.tag.split('}')[-1] == 'image':
                    image = safe_url(child.get('url') or child.text)
                    if image:
                        break
        if not image and default_source:
            blob = description + ' ' + ' '.join(c.text or '' for c in node.iter()
                                                if c.tag.split('}')[-1] == 'encoded')
            m = re.search(r'<img\b[^>]*\bsrc=["\']([^"\']+)', blob, re.I)
            if m:
                image = safe_url(html.unescape(m.group(1)))
        # Doar titlu + fragment scurt (max ~200 caractere, limita Mediafax),
        # cu sursa și link la original; niciodată textul integral.
        summary = clean(description) if default_source else ''
        if len(summary) > 200:
            summary = summary[:197].rsplit(' ', 1)[0] + '…'
        src = node.find('source')
        items.append({
            'id': hashlib.sha256(link.encode()).hexdigest()[:20],
            'title': title, 'url': link, 'source': source,
            'source_url': safe_url(src.get('url')) if src is not None else '',
            'published': published, 'image': image, 'summary': summary})
    if not items:
        raise ValueError('Empty feed')
    return items[:70]


def image_key(url):
    """Cheie pentru aceeași poză servită la URL-uri ușor diferite:
    fără query/fragment, fără sufixe de mărime (-800x450, /400/225/,
    960px-, -scaled etc.)."""
    try:
        p = urlparse(url or '')
    except ValueError:
        return ''
    if not p.netloc:
        return ''
    path = urllib.parse.unquote(p.path or '').lower()
    path = re.sub(r'/\d{2,4}x\d{2,4}/', '/', path)
    path = re.sub(r'/\d{2,4}/\d{2,4}/', '/', path)
    path = re.sub(r'/\d{2,4}px-', '/', path)
    path = re.sub(r'[-_]\d{2,4}x\d{2,4}(?=\.[a-z0-9]+$)', '', path)
    path = re.sub(r'[-_](?:small|medium|large|thumb|thumbnail|scaled|'
                  r'cropped)(?=\.[a-z0-9]+$)', '', path)
    return p.netloc.lower() + path


_TITLE_STOP = set('a al ale au ca care ce cu de din este fost in la mai nu o '
                  'pe pentru prin sa se si sunt un unei'.split())


def title_tokens(title):
    t = unicodedata.normalize('NFD', (title or '').lower())
    t = ''.join(c for c in t if not unicodedata.combining(c))
    return {w for w in re.findall(r'[a-z0-9]+', t)
            if (len(w) > 2 or w.isdigit()) and w not in _TITLE_STOP}


def same_story(a, b):
    """Titluri despre același eveniment (ex. Digi24 + Mediafax despre
    cazul Arad): redacțiile folosesc adesea aceeași poză de agenție,
    chiar dacă URL-urile diferă complet între gazde."""
    if not a or not b:
        return False
    inter = len(a & b)
    return inter >= 5 and inter / min(len(a), len(b)) >= 0.5


def same_story_strict(a, b):
    """Prag mai strict pentru retrogradarea știrii duplicate din primele
    18 carduri: prinde perechea Nicușor Dan/colinde (5 cuvinte comune,
    raport 0,56), dar nu contopește știri distincte despre aceeași
    echipă/temă (ex. Craiova play-off vs Craiova învinsă, raport 0,50)."""
    if not a or not b:
        return False
    inter = len(a & b)
    ratio = inter / min(len(a), len(b))
    return (inter >= 5 and ratio >= 0.55) or (inter >= 8 and ratio >= 0.45)


def _stem(word):
    for suffix in ('iilor', 'ilor', 'ului', 'elor', 'ile', 'ele', 'ii', 'ei'):
        if len(word) > 5 and word.endswith(suffix):
            return word[:-len(suffix)]
    if len(word) > 6 and word[-1] in 'aiu':
        return word[:-1]
    return word


def _flat(text):
    t = unicodedata.normalize('NFD', (text or '').lower())
    return ''.join(c for c in t if not unicodedata.combining(c))


def same_story_titles(title_a, title_b):
    """Aceeași știre: titluri similare sau același citat atribuit aceleiași
    persoane (ex. Zelenski: „Ca în prima zi de război” în două redacții,
    cu restul titlului complet diferit)."""
    if same_story_strict(title_tokens(title_a), title_tokens(title_b)):
        return True

    def quote_tokens(title):
        out = set()
        for quote in re.findall(r'[„"«]([^”"»]{3,})[”"»]', title or ''):
            out |= {_stem(w) for w in re.findall(r'[a-z0-9]+', _flat(quote))}
        return out

    def proper_names(title):
        words = re.findall(r'[A-ZĂÂÎȘȚ][a-zăâîșț]+', title or '')
        return {_flat(w) for w in words[1:]}

    return len(quote_tokens(title_a) & quote_tokens(title_b)) >= 4 and \
        bool(proper_names(title_a) & proper_names(title_b))


_EVENT_CONCEPTS = [
    ('drone', r'dron\w*'),
    ('ship', r'\b(nav[aei]\w*|vasul|vasele)\b'),
    ('blacksea', r'marea neagra|sulina|bara sulina'),
    ('attack', r'\b(lovit\w*|atacat\w*|atacul|incident\w*|exploz\w*)\b'),
    ('earthquake', r'\b(cutremur\w*|seism\w*)\b'),
    ('fire', r'\bincendi\w*\b'),
    ('flood', r'\binundat\w*\b'),
    ('crash', r'\baccident\w*\b'),
    ('strike', r'\b(greva|greve|protest\w*)\b'),
    ('arrest', r'\b(arestat\w*|retinut\w*|arestul)\b'),
    ('death', r'\b(murit|deces\w*|morti|victime)\b'),
    ('missile', r'\b(rachete|racheta|missile)\b'),
    ('hostage', r'\b(ostatici|rapit\w*)\b'),
    ('election', r'\b(alegeri|alegerile|votul|scrutin\w*)\b'),
]
_EVENT_ANCHORS = {'drone', 'blacksea', 'earthquake', 'missile', 'hostage'}
_EVENT_COMMON = set(
    'romania romanilor romaneasca guvernul presedintele ministrul '
    'anuntat potrivit vineri joi miercuri marti luni sambata duminica '
    'informat informeaza precizari declarat declara sustine spune '
    'noul noua mare mari primul prima dupa despre pentru comunicat '
    'deputat guvernul rusia ucraina europa bucuresti presedinte '
    'ministru partidul politica nationala'.split())


def event_fingerprint(item):
    """Amprenta evenimentului: concepte rare din titlu (dronă + nave +
    Marea Neagră/Sulina), ca aceeași știre rescrisă cu titluri complet
    diferite de 3 redacții să fie recunoscută ca un singur eveniment."""
    t = _flat(item.get('title') or '')
    return {name for name, pat in _EVENT_CONCEPTS if re.search(pat, t)}


def _rare_tokens(title):
    return {_stem(w) for w in title_tokens(title)
            if len(w) >= 7 and w not in _EVENT_COMMON}


def _proper_tokens(title):
    words = re.findall(r'[A-ZĂÂÎȘȚ][a-zăâîșț]+', title or '')
    return {_flat(w) for w in words[1:]} - _EVENT_COMMON


def _within_48h(a, b):
    try:
        ta = datetime.fromisoformat((a.get('published') or '').replace('Z', '+00:00'))
        tb = datetime.fromisoformat((b.get('published') or '').replace('Z', '+00:00'))
    except ValueError:
        return True
    return abs((ta - tb).total_seconds()) <= 48 * 3600


def same_event(a, b):
    """Același eveniment: titluri similare SAU amprentă comună de
    concepte rare (≥3 concepte, dintre care cel puțin o ancoră rară,
    în 48h) SAU ≥3 cuvinte rare comune + un nume propriu comun."""
    if same_story_titles(a['title'], b['title']):
        return True
    if not _within_48h(a, b):
        return False
    shared = event_fingerprint(a) & event_fingerprint(b)
    if len(shared) >= 3 and shared & _EVENT_ANCHORS:
        return True
    if len(_rare_tokens(a['title']) & _rare_tokens(b['title'])) >= 3 and \
            bool(_proper_tokens(a['title']) & _proper_tokens(b['title'])):
        return True
    # Același eveniment cu titluri rescrise: nume propriu comun +
    # cuvinte de conținut comune (Angela Merkel / alertă / locuință),
    # sau același număr distinctiv + cuvinte comune (7,3% alocații/
    # pensii, 12 ani magistrați). Flexiunile românești se compară prin
    # prefix, iar anii calendaristici nu contează ca număr.
    def pref(title):
        return {(w[:6] if len(w) >= 7 else w)
                for w in title_tokens(title)}
    shared = pref(a['title']) & pref(b['title'])
    proper = {w[:5] for w in _proper_tokens(a['title'])} & \
        {w[:5] for w in _proper_tokens(b['title'])}
    if proper and len(shared) >= 3:
        return True
    numbers = {w for w in shared if w.isdigit()
               and not (len(w) == 4 and w.startswith('20'))}
    return bool(numbers) and len(shared) >= 3


# Teme „de declarație” pentru Top vs Ultimele (v5.7): aceeași declarație
# a aceluiași oficial, rescrisă de două redacții (Nazare/buget 2027 vs
# Ministrul Finanțelor/Legea Bugetului; cele două TVA „prematur”), nu
# trebuie să apară și în Top, și în Ultimele, nici de două ori în Top.
_TOPIC_CONCEPTS = [
    ('buget', r'\bbuget\w*\b'),
    ('tva', r'\btva\b'),
    ('finante', r'\b(finante\w*|financiar\w*)\b'),
    ('deficit', r'\bdeficit\w*\b'),
    ('impozit', r'\b(impozit\w*|taxe|accize)\b'),
    ('pensii', r'\b(pensii\w*|pensionar\w*)\b'),
    ('salarii', r'\b(salari\w*|indemnizati\w*|alocati\w*)\b'),
    ('inflatie', r'\binflat\w*\b'),
    ('bani', r'\b(bani\w*|plat\w*|incasar\w*)\b'),
    ('reducere', r'\b(reducer\w*|scader\w*|micsorar\w*)\b'),
    ('sabotaj', r'\bsabotaj\w*\b'),
    ('cutremur', r'\b(cutremur\w*|seism\w*)\b'),
    ('drona', r'\bdron\w*\b'),
    ('deces', r'\b(a murit|deces\w*|s-a stins)\b'),
]


def _topic_fingerprint(item):
    t = _flat((item.get('title') or '') + ' ' + (item.get('summary') or ''))
    return {name for name, pat in _TOPIC_CONCEPTS if re.search(pat, t)}


def same_event_top(a, b):
    """Regulă mai strictă, doar pentru selecția Top: același eveniment
    SAU aceeași temă de declarație — ≥2 concepte-temă comune (buget +
    finanțe) ori 1 concept tare (TVA/buget/sabotaj) + ≥2 cuvinte de
    conținut comune (TVA + prematur + reducere), în 48h."""
    if same_event(a, b):
        return True
    if not _within_48h(a, b):
        return False
    shared_topics = _topic_fingerprint(a) & _topic_fingerprint(b)
    if len(shared_topics) >= 2:
        return True

    def pref(title):
        return {(w[:6] if len(w) >= 7 else w)
                for w in title_tokens(title)}

    shared_words = len(pref(a['title']) & pref(b['title']))
    if shared_topics & {'tva', 'buget', 'sabotaj', 'cutremur'}:
        return shared_words >= 2
    # Același grup de teme + cuvinte comune: declarațiile ministrului
    # de Finanțe despre TVA și despre buget sunt același eveniment de
    # presă, chiar dacă conceptul exact diferă (TVA vs buget).
    groups = [{'buget', 'tva', 'finante', 'deficit', 'impozit',
               'pensii', 'salarii', 'inflatie', 'bani'},
              {'sabotaj', 'cutremur', 'drona', 'deces'}]
    ta, tb = _topic_fingerprint(a), _topic_fingerprint(b)
    return shared_words >= 2 and any(ta & g and tb & g for g in groups)


def demote_duplicate_stories(items):
    """Aceeași știre de la mai multe surse apare o singură dată în
    primele carduri: reprezentantul grupului (preferat: cu poză reală,
    apoi rezumatul cel mai complet, apoi cel mai vechi) ia locul celei
    mai noi apariții din grup, iar duplicatele trec la coada listei
    (deci după primele 18), fără să fie șterse."""
    n = len(items)
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for i in range(n):
        for j in range(i + 1, n):
            if same_event(items[i], items[j]):
                parent[find(i)] = find(j)
    groups = {}
    for i in range(n):
        groups.setdefault(find(i), []).append(i)
    if all(len(g) == 1 for g in groups.values()):
        return items
    representative = {}
    for root, members in groups.items():
        representative[root] = min(members, key=lambda i: (
            not items[i].get('image'),
            -len(items[i].get('summary') or ''),
            items[i].get('published') or '9999'))
    ordered, demoted, emitted = [], [], set()
    for i, item in enumerate(items):
        root = find(i)
        if len(groups[root]) == 1:
            ordered.append(item)
        elif root not in emitted:
            emitted.add(root)
            ordered.append(items[representative[root]])
            demoted.extend(items[m] for m in groups[root]
                           if m != representative[root])
    return ordered + demoted


def dedupe_photos(items):
    """Nicio poză repetată în aceeași categorie/pagină: prima știre își
    păstrează poza reală; duplicatele (același URL normalizat sau aceeași
    știre din altă sursă) rămân fără imagine și frontend-ul le dă o poză
    tematică unică de rezervă."""
    seen_keys, story_titles = set(), []
    for item in items:
        if not item.get('image'):
            continue
        key = image_key(item['image'])
        tokens = title_tokens(item['title'])
        if (key and key in seen_keys) or \
                any(same_story(tokens, seen) for seen in story_titles):
            item['image'] = ''
            # Lanț de aceeași știre: și titlul fără poză contează la
            # comparațiile următoare (Digi24≈Ziare.com≈Adevărul).
            story_titles.append(tokens)
        else:
            if key:
                seen_keys.add(key)
            story_titles.append(tokens)
    return items


def balance_sources(items, window=18, cap=5):
    """Primele `window` carduri (prima pagină de grilă) echilibrate între
    surse: nicio sursă peste `cap`, iar Ziare.com și HotNews au cel puțin
    3 carduri fiecare (Mediafax și Digi24 cel puțin 2), când există în
    date. Selecția din fereastră se afișează cronologic (cea mai nouă
    știre rămâne prima/hero), restul rămâne cronologic. Nu se pierde
    niciun articol; doar ordinea se schimbă."""
    if len(items) <= 1:
        return items
    window = min(window, len(items))
    minimums = {'Ziare.com': 3, 'HotNews': 3, 'Mediafax': 2, 'Digi24': 2}
    selected, counts = [], {}

    def take(item):
        selected.append(item)
        counts[item['source']] = counts.get(item['source'], 0) + 1

    def duplicate(item):
        return any(same_event(item, seen)
                   for seen in selected)

    take(items[0])  # cea mai nouă știre rămâne prima
    chosen = {id(items[0])}
    for source, minimum in minimums.items():
        for item in items:
            if counts.get(source, 0) >= minimum or len(selected) >= window:
                break
            if item['source'] == source and id(item) not in chosen \
                    and not duplicate(item):
                take(item)
                chosen.add(id(item))
    # Umple fereastra cronologic, cu plafon per sursă și fără aceeași
    # știre de două ori; relaxează plafonul doar dacă nu sunt destule
    # surse, iar duplicatele sunt admise doar ca ultimă soluție (dacă
    # altfel fereastra nu se poate umple deloc).
    limit, allow_duplicates = cap, False
    while len(selected) < window:
        progressed = False
        for item in items:
            if len(selected) >= window:
                break
            if id(item) in chosen or counts.get(item['source'], 0) >= limit:
                continue
            if not allow_duplicates and duplicate(item):
                continue
            take(item)
            chosen.add(id(item))
            progressed = True
        if not progressed:
            if limit < window:
                limit += 1
            elif not allow_duplicates:
                allow_duplicates = True
            else:
                break
    selected.sort(key=lambda x: x['published'] or '', reverse=True)
    rest = [x for x in items if id(x) not in chosen]
    return selected + rest


# Categoria București: DOAR știri despre București (cererea lui Alin,
# 2026-12-18). Politica națională/guvernul/parlamentul aflate în București
# NU contează dacă știrea nu e despre oraș; Ilfovul (Otopeni, Voluntari,
# Popești etc.) nu contează fără mențiune explicită de București.
_BUCHAREST_MARKERS = re.compile(
    r'\b(bucuresti\w*|bucurestean\w*|primaria capitalei|primarul capitalei|'
    r'primar general|primaria generala|consiliul general al municipiului|'
    r'cgmb|sectorul [1-6]\b|sector [1-6]\b|primaria sectorului|'
    r'primarul sectorului|stb|metrorex|magistrala m[1-6]\b|'
    r'termoenergetica|apa nova|politia locala (bucuresti|sector)|'
    r'centura (bucurestiului|capitalei)|arena nationala|'
    r'spitalul (fundeni|floreasca|universitar|bagdasar|marie curie|elias|'
    r'colentina|grigore alexandrescu|gomoiu|filantropia|panduri)|'
    r'institutul (clinic fundeni|national de boli infectioase matei bals)|'
    r'matei bals|aeroportul baneasa|parcul (herastrau|cismigiu|tineretului|'
    r'izvor|carol|alexandru ioan cuza|ior)|lacul (herastrau|floreasca|tei)|'
    r'piata (universitatii|romana|victoriei|unirii|obor|sudului|'
    r'constitutiei|presei libere|revolutiei)|calea (victoriei|mosilor|'
    r'rahovei|giulesti|ferentari|13 septembrie)|soseaua (kiseleff|'
    r'pantelimon|colentina|stefan cel mare|mihai bravu|pipera|'
    r'virtutii|salaj|berceni|oltenitei|giurgiului|alexandriei|'
    r'chitila|bucuresti-ploies\w*)|bulevardul (unirii|magheru|dacia|'
    r'aviatorilor|primaverii|decebal|basarabia|chisinau|camil ressu|'
    r'theodor pallady|iuliu maniu|timisoara|ghencea|eroilor|'
    r'independentei|regina elisabeta|carol i|ferdinand|pache protopopescu|'
    r'lacul tei|barbu vacarescu|calea floreasca|mihai bravu|'
    r'nicolae grigorescu|1 decembrie 1918|metalurgiei|tineretului|'
    r'constantin brancoveanu|alexandru obregia|dimitrie cantemir|'
    r'gheorghe sincai|marasesti|lascar catargiu|ion mihalache|'
    r'nicolae titulescu|expozitiei|poligrafiei|aerogarii)|'
    r'(cartierul|zona|strada) (berceni|pantelimon|titan|balta alba|'
    r'dristor|obor|colentina|floreasca|dorobanti|baneasa|rahova|'
    r'ferentari|giulesti|crangasi|drumul taberei|ghencea|cotroceni|'
    r'vitan|dudesti|iancului|muncii|gorjului|lujerului|pacii|'
    r'aparatorii patriei|tineretului|brancoveanu|andronache|'
    r'fundeni|baicului|doamna ghica|pantelimon|salajan|ozana|'
    r'ramnicu sarat|delfinului|militari|aviation|aviatiei|'
    r'baneasa|primaverii|herastrau|stefan cel mare|mosilor|'
    r'unirii|universitatii|romana|victoriei|timpuri noi|'
    r'eroii revolutiei|aparatorii|piata sudului|berceni)|'
    r'\b(berceni|pantelimon|balta alba|dristor|colentina|floreasca|'
    r'dorobanti|baneasa|rahova|ferentari|giulesti|crangasi|'
    r'drumul taberei|ghencea|herastrau|cismigiu|'
    r'andronache|baicului|salajan|ozana|delfinului|aviatiei|'
    r'aparatorii patriei|eroii revolutiei)\b)')
_BUCHAREST_CAPITAL = re.compile(
    r'\b(capitala|capitalei)\b(?!\s+(europeana|culturala|mondiala|'
    r'ucrainei|rusiei|frantei|germaniei|italiei|spaniei|poloniei|'
    r'ungariei|bulgariei|moldovei|turciei|grecei|austriei|cehiei|'
    r'slovaciei|croatiei|serbiei|sloveniei|lituaniei|letoniei|'
    r'estoniei|finlandei|suedei|norvegiei|danemarcei|irlandei|'
    r'portugaliei|olandei|belgiei|elvetiei|marii britanii|'
    r'statelor unite|sua|chinei|japoniei|coreei|israelului|'
    r'iranului|irakului|siriei|libanului|egiptului))')
_BUCHAREST_ILFOV_ONLY = re.compile(
    r'\b(ilfov|otopeni|voluntari|popesti-leordeni|popesti|chiajna|'
    r'buftea|bragadiru|magurele|domnesti|corbeanca|mogosoaia|'
    r'balotesti|snagov|pipera|tunari|stefanestii de jos|'
    r'cernica|glina|jilava|1 decembrie ilfov)\b')


_BUCHAREST_STRONG = re.compile(
    r'\b(primaria capitalei|primarul capitalei|primar general|'
    r'primaria generala|consiliul general al municipiului|cgmb|'
    r'sectorul [1-6]\b|primaria sectorului|primarul sectorului|'
    r'stb|metrorex|termoenergetica|apa nova)\b')


def is_bucharest(item):
    """True doar dacă știrea e clar despre București: marker de oraș în
    TITLU (numele orașului, primărie/sectoare, STB/Metrorex, cartiere,
    piețe/bulevarde/spitale/parcuri bucureștene, „capitala” în sensul
    românesc) sau instituție bucureșteană în rezumat. O mențiune
    întâmplătoare a orașului doar în rezumat (firmă fondată acolo,
    persoană care se mută) nu ajunge. Fără marker = nu intră, oricât
    de puține știri rămân (nu se umple cu știri naționale)."""
    title = _flat(item.get('title') or '')
    summary = _flat(item.get('summary') or '')
    if re.search(r'bursa (de la|de valori) bucuresti', title):
        return False  # nume de instituție financiară națională, nu orașul
    if 'bucuresti' in title:
        return True
    if _BUCHAREST_ILFOV_ONLY.search(title):
        return False
    if _BUCHAREST_MARKERS.search(title) or \
            _BUCHAREST_CAPITAL.search(title):
        return True
    return bool(_BUCHAREST_STRONG.search(summary))

# Fiecare categorie cu știrile ei caracteristice (Alin, 2026-12-18):
# fluxurile directe generale (HotNews/Libertatea/Digi24) NU mai intră
# nefiltrate în categorii tematice. Un articol intră doar dacă titlul
# (sau, pentru markeri puternici, rezumatul) arată tema categoriei.
# home/breaking/press/trending sunt generale prin definiție.
_CATEGORY_RULES = {
 'romania': r'\b(romania|romaniei|romanesc\w*|romani|romanilor|bucuresti\w*|capitala|guvernul|parlamentul|presedintele romaniei|ministrul|ministerul|primaria|judetul|autostrada|calea ferata|cfr|anaf|bnr|ins|dsu|isu|politia romana|armata romana|mapn|mae|ccr|iccj|dna|diicot)\b',
 'international': r'\b(sua|statele unite|rusia|rusiei|ucraina|ucrainei|europa|uniunea europeana|ue|nato|onu|germania|franta|italia|spania|polonia|ungaria|bulgaria|moldova|turcia|grecia|austria|cehia|slovacia|croatia|serbia|marea britanie|regatul unit|anglia|londra|paris|berlin|roma|madrid|kiev|moscova|washington|new york|china|japonia|coreea|israel|iran|irak|siria|liban|egipt|cuba|pakistan|india|brazil|argentina|mexic|canada|australia|trump|zelenski|putin|meloni|macron|orban|ursula|comisia europeana|parlamentul european|consiliul european|g7|g20|fmi|banca mondiala|oms|ambasador\w*|ambasada|strainatate|international\w*|mondial\w*|global\w*)\b',
 'sport': r'\b(fotbal\w*|handbal\w*|baschet\w*|tenis\w*|volei|rugby|atletism|inot|box|mma|formula 1|f1|motogp|ciclism|schi|gimnastica|olimpiad\w*|campionat\w*|superliga|liga 1|liga campionilor|champions league|europa league|cupa romaniei|cupa mondiala|euro 20\d\d|mondialul|meci\w*|gol\w*|antrenor\w*|jucator\w*|fotbalist\w*|portar\w*|atacant\w*|mijlocas\w*|fundas\w*|arbitr\w*|play-off|playoff|retrograd\w*|transfer\w*|echipa nationala|nationala romaniei|fcsb|dinamo|rapid|cfr cluj|universitatea craiova|farul|petrolul|otelul|uta|hermannstadt|sepsi|csm bucuresti|steaua|simona halep|halep|sabalenka|djokovic|alcaraz|sinner|verstappen|hamilton|sportiv\w*|sportul|sport\b|medalie\w*|podium|finala|semifinala|sferturi|remiza|victorie|infrangere|clasament|derby|stadion\w*|suporteri|galerie|selectioner|convocat\w*|accidentat\w*|scor\b|etapa a|etapa \d|grupa \w|calificare|eliminat\w* din|promovat\w*|retrogradat\w*)\b',
 'politics': r'\b(guvernul|guvernului|parlament\w*|partid\w*|ministru\w*|minister\w*|premier\w*|presedinte\w*|alegeri|vot\w*|lege|legii|proiect de lege|ordonanta\w*|deputat\w*|senator\w*|primar\w*|coalitie|opozitie|aur|psd|pnl|usr|udmr|sos romania|bolojan|nicusor dan|ciolacu|ciucu|grindeanu|kelemen|simion|lasconi|geoana|iohannis|executivul|palatul victoria|palatul parlamentului|cotroceni|ccr|curtea constitutionala|referendum|aparare nationala|frontiera|securitate nationala|csat|sri|sie|consiliul local|consiliul judetean|prefect\w*|politica romaneasca|politicieni romani|demisia ministrului|demisia premierului|remaniere|motiu\w* de cenzura|bugetul de stat)\b',
 'economy': r'\b(economie|economic\w*|buget\w*|salari\w*|pensii\w*|alocatii\w*|inflatie|preturi\w*|taxe|impozit\w*|tva|accize|banca|banci|bnr|curs valutar|euro|dolar\w*|leu|lei\b|afaceri|compani\w*|firme|angajat\w*|angajari|somaj|piata muncii|investiti\w*|investitor\w*|export\w*|import\w*|industrie|industrial\w*|agricultura|fermieri|energie|electricitate|gaze naturale|petrol|carburant\w*|benzina|motorina|facturi|consumator\w*|comert|vanzari|profit|pierderi|cifra de afaceri|faliment|insolventa|imobiliare|locuinte|credite|dobanzi|datorie publica|deficit|pib|crestere economica|recesiune|antreprenor\w*|startup|retail|supermarket|producator\w*|fabrica|uzina|platite|plati|indemnizatii|venituri|cheltuieli|fondul de rezerva|autostrada|autostrazi|infrastructura|transportatori|taximetristi|tarife|scumpiri|ieftiniri|depozit\w*|logistic\w*|e-commerce|comert online|magazin\w* online|marketplace|shein|temu|aliexpress|emag|curier\w*|livrari|centru de distributie|lant de aprovizionare|comerciant\w*|mall\w*)\b',
 'markets': r'\b(bursa|burse|actiuni\w*|bitcoin|crypto|criptomoned\w*|ethereum|solana|ripple|indicele|indici|bvb|tranzacti\w*|investitori|obligatiuni\w*|cotati\w*|bet\b|dow jones|nasdaq|s&p|wall street|aurul|argintul|petrolul brent|wti|rulaj\w*|capitalizare|listare|ipo|dividende)\b',
 'tech': r'\b(tehnologie|tehnologic\w*|inteligenta artificiala|\bia\b|chatgpt|openai|google|apple|microsoft|meta|amazon|nvidia|samsung|iphone|android|smartphone|telefon mobil|gadget\w*|software|aplicatie|aplicatii|internet|online|digital\w*|robot\w*|drone comerciale|drone de livrare|computer\w*|laptop|procesor|cip\w*|semiconductor\w*|5g|6g|telecom|orange|vodafone|digi mobil|retea sociala|facebook|instagram|tiktok|youtube|whatsapp|securitate cibernetica|atac cibernetic|atacuri cibernetice|hacker\w*|cibernetic\w*|date personale|parola|parole|cloud|server\w*|programator\w*|it\b|startup tech|vehicul electric|masina electrica|tesla|spacex|starlink|satelit\w*|bratara inteligenta|ceas inteligent|smartwatch|casti wireless|console|playstation|xbox|nintendo|joc video|gaming)\b',
 'health': r'\b(sanatate|sanatatii|spital\w*|medic\w*|pacient\w*|boala|boli|cancer|oncologic\w*|virus\w*|vaccin\w*|gripa|covid|infecti\w*|cnas|ministerul sanatatii|rezidentiat|tarife de garda|garda\b|urgente|upu|smurd|ambulanta|tratament\w*|terapie|chirurg\w*|operatie|transplant|donatori|farmacie|medicamente|antibiotic\w*|diabet|tensiune|inima|cardiovascular\w*|avc|accident vascular|dementa|alzheimer|sanatate mintala|psiholog\w*|nutritie|obezitate|protonoterapie|radioterapie|chimioterapie|analize medicale|screening|epidemie|pandemie|ebola|rujeola|hepatita|tuberculoza)\b',
 'entertainment': r'\b(film\w*|actor\w*|actrita|muzica|muzical\w*|concert\w*|vedeta|vedete|vocea romaniei|teatru|cinema|serial\w*|netflix|hbo|disney|horoscop|manele|rochia|tinuta|festival\w*|spectacol\w*|cantaret\w*|cantareata|artist\w*|album|piesa|melodie|hit\b|topuri muzicale|premiu|premii|oscar|grammy|cannes|carte|romanul|roman clasic|roman de|scriitor\w*|autor\w*|literatura|poezie|expozitie|muzeu|dans\w*|umor|comedie|reality show|emisiune|prezentator\w*|influencer\w*|tiktok|instagram|youtube|colinde|targ de craciun)\b',
 'science': r'\b(stiinta|stiintific\w*|cercetator\w*|cercetare|nasa|esa|spatiu|spatial\w*|universul observabil|planeta|planete|telescop\w*|fizica|chimie|biologie|arheolog\w*|fosil\w*|descoperire stiintifica|descoperiri medicale|astronom\w*|galaxie|stea|stele|gaura neagra|marte|luna\b|soarele|sistem solar|asteroid\w*|cometa|eclipsa|genetica|adn|evolutie|specie|specii|clima antica|geolog\w*|vulcan\w*|oceanograf\w*|adancurile oceanului|expeditie|laborator\w*|experiment\w*|memorie|creier|neurostiinta|cuantic\w*)\b',
 'environment': r'\b(mediu|clima|climatic\w*|poluare|poluat\w*|natura|padure|paduri|reciclare|deseuri|emisii|carbon|co2|animale salbatice|arie protejata|parc national|biodiversitate|specii protejate|ursi|lupi|seceta|canicula|inundatii|defrisare|taiere ilegala|ape|rau\b|rauri|lacuri|delta dunarii|aer curat|calitatea aerului|indicele calitatii aerului|antipoluare|centura verde|spatii verzi|plantare|impadurire|energie verde|regenerabil\w*|panouri solare|eoliene|sustenabil\w*)\b',
 'alerts': r'\b(alerta|alerte|ro-alert|cutremur\w*|seism\w*|incendiu\w*|accident\w*|inundati\w*|furtuna|vijelie|cod galben|cod portocaliu|cod rosu|isu|dsu|evacuare|evacuati|explozie|explozii|prabusire|deraiere|coliziune|victime|raniti|decedat|morti|disparut\w*|cautat de politie|interventie|pompieri|salvamont|avalanse|alunecare de teren|grindina|viscol|ceata densa|canicula extrema|ger)\b',
}
_CATEGORY_COMPILED = {k: re.compile(v) for k, v in _CATEGORY_RULES.items()}



# Breaking News: DOAR știri de șoc din România (Alin, 2026-12-21):
# sabotaj/atac în România, cutremur resimțit în România, virus/epidemie
# în România, moartea unei persoane cunoscute cu legătură cu România,
# accident grav/incendiu/explozie în România, alertă majoră RO.
# Străinătatea fără impact în România, politica/economia de rutină,
# sportul, entertainmentul și horoscopul NU intră. Puține = corect.
_RO_PLACES = (
    'bucuresti|cluj|timisoara|iasi|constanta|craiova|brasov|galati|'
    'ploiesti|oradea|braila|arad|pitesti|sibiu|bacau|targu mures|'
    'baia mare|buzau|botosani|satu mare|ramnicu valcea|drobeta|suceava|'
    'piatra neamt|targu jiu|targoviste|focsani|bistrita|resita|tulcea|'
    'slatina|calarasi|giurgiu|deva|hunedoara|zalau|sfantu gheorghe|'
    'alba iulia|vaslui|roman|turda|medias|lugoj|miercurea ciuc|petrosani|'
    'pascani|mangalia|tecuci|slobozia|alexandria|voluntari|ilfov|'
    'maramures|transilvania|moldova|oltenia|muntenia|dobrogea|banat|'
    'crisana|vrancea|vrancei|buzau|constantei|'
    'vrancei|galatiului|iasiului|clujului|timis|timisoarei|brasovului|'
    'sibiului|arges|dambovita|prahova|neamt|sucevei|bacau|botosani|'
    'vasluiului|ialomita|calarasiului|giurgiului|teleorman|olt|dolj|'
    'gorj|valcea|mehedinti|cara[șs]-severin|caras severin|aradului|'
    'bihor|satu mare|salaj|bistrita-nasaud|harghita|covasna|mures|'
    'alba|hunedoarei|vrancea|tulcei|constanta|vrancea')
_RO_CONTEXT = re.compile(
    r'\b(romania|romaniei|romanesc\w*|romani\b|romanilor|ro-alert|'
    r'isu|dsu|mapn|spatiul aerian romanesc|spatiu aerian romanesc|'
    r'judetul|judete|in tara|la noi in tara|' + _RO_PLACES + r')\b')
_FOREIGN = re.compile(
    r'\b(sua|statele unite|rusia|ucraina|germania|franta|italia|spania|'
    r'polonia|poloniei|ungaria|ungariei|bulgaria|bulgariei|turci\w*|grecia|greciei|austria|austriei|cehia|cehiei|slovacia|slovaciei|'
    r'croatia|serbia|marea britanie|anglia|londra|paris|berlin|roma|'
    r'madrid|kiev|moscova|washington|china|japonia|coreea|israel|iran|'
    r'irak|siria|liban|egipt|cuba|pakistan|india|brazil\w*|argentina|'
    r'mexic|canada|australia|strainatate|in afara tarii)\b')
_SHOCK = re.compile(
    r'\b(sabotaj\w*|atentat\w*|atac terorist|atac armat|atac cu drone|'
    r'atac cu rachete|atac cibernetic major|atac cibernetic|'
    r'cutremur\w*|seism\w*|virus\w*|epidemie|pandemie|focar de|'
    r'alerta sanitara|carantina|ro-alert|alerta extrema|alerta aeriana|'
    r'spatiul aerian|spatiu aerian|drone\w* (in|peste|deasupra)|'
    r'incursiune de drone|cod rosu|inundatii severe|inundatii|'
    r'evacuare|evacuati|stare de urgenta|explozie|explozii|'
    r'incendiu\w*|prabusire|prabusit\w*|deraiere|deraiat\w*|'
    r'accident (grav|mortal|rutier|feroviar|aviatic)|'
    r'carambol|coliziune|plan rosu|victime|morti si raniti|'
    r'a murit|decesul|s-a stins din viata|a incetat din viata|'
    r'gasit mort|gasita moarta|ucis\w*|impuscat\w*|injunghiat\w*|'
    r'luat ostatici|ostatici|rapit\w*|disparut\w* fara urma)\b')
_DEATH = re.compile(
    r'\b(a murit|decesul|s-a stins din viata|a incetat din viata)\b')
_KNOWN_ROLE = re.compile(
    r'\b(fostul presedinte|fost presedinte|presedintele romaniei|'
    r'actor\w*|actrita|cantaret\w*|cantareata|artist\w*|sportiv\w*|'
    r'fotbalist\w*|politician\w*|ministru\w*|premier\w*|senator\w*|'
    r'deputat\w*|scriitor\w*|regizor\w*|prezentator\w*|vedeta|'
    r'campion\w*|antrenor\w*|patriarh\w*|mitropolit\w*|episcop\w*|'
    r'academician\w*|profesor universitar|om de afaceri cunoscut)\b')
_ROUTINE_EXCLUDE = re.compile(
    r'\b(horoscop|meci\w*|gol\w*|campionat\w*|superliga|transfer\w*|'
    r'concert\w*|film\w*|serial\w*|vedeta a|accize|tva|impozit\w*|'
    r'salariul minim|bugetul|proiect de lege|ordonanta|alegeri|vot\w*|'
    r'bitcoin|crypto|bursa|actiuni|alerta de calatorie|alerta de securitate bitcoin)\b')


_MONTHS_RO = {name: i + 1 for i, name in enumerate(
    'ianuarie februarie martie aprilie mai iunie iulie august '
    'septembrie octombrie noiembrie decembrie'.split())}
# Deces: legătură explicită cu România în titlu/rezumat (v5.7) — numele
# propriu sau faima nu mai ajung: campionul Stanley, Lance Henriksen și
# Frankie Valli nu au nicio legătură cu România, deci nu intră.
_RO_DEATH_LINK = re.compile(
    r'\b(romania|romaniei|romanesc\w*|romanilor|romani\b|national\w*|'
    r'originar\w*|din tara|la noi|' + _RO_PLACES + r')\b')
# Incendiu: doar grav — victime/spital/evacuare/pagube majore (v5.7).
# Apartamentul din Timișoara (minor + 3 adulți la spital) rămâne;
# uscătorul de cereale din Brăila, fără victime, iese.
_FIRE_SERIOUS = re.compile(
    r'\b(spital\w*|victime|ranit\w*|morti|decedat\w*|evacuat\w*|'
    r'intoxicat\w*|arsuri|plan rosu|distrus\w* complet|pagube (majore|'
    r'mari|insemnate)|milioane de (lei|euro)|hectare|a murit)\b')


def _breaking_fresh(item):
    """Fereastra de 48h (v5.7): data publicării ȘI data explicită din
    titlu („PREA MULT BANCIU, 17 decembrie” republicat pe 21 decembrie
    e vechi, chiar dacă feed-ul îl dă ca nou)."""
    now = datetime.now(timezone.utc)
    try:
        pub = datetime.fromisoformat(
            (item.get('published') or '').replace('Z', '+00:00'))
        if pub.tzinfo is None:
            pub = pub.replace(tzinfo=timezone.utc)
        if (now - pub).total_seconds() > 48 * 3600:
            return False
    except ValueError:
        pass
    title = _flat(item.get('title') or '')
    for day, month in re.findall(
            r'\b(\d{1,2})\s+(' + '|'.join(_MONTHS_RO) + r')\b', title):
        try:
            named = datetime(now.year, _MONTHS_RO[month], int(day),
                             tzinfo=timezone.utc)
        except ValueError:
            continue
        age = (now - named).total_seconds()
        if 48 * 3600 < age < 60 * 24 * 3600:
            return False
    return True


def is_breaking_shock_ro(item):
    """True doar pentru șoc + România. Titlul decide șocul; contextul
    românesc poate veni din titlu sau rezumat. Moartea intră doar pentru
    persoană cunoscută cu legătură explicită cu România în titlu/rezumat
    (v5.7); incendiul doar dacă e grav; totul în ultimele 48h."""
    title = _flat(item.get('title') or '')
    summary = _flat(item.get('summary') or '')
    if not _breaking_fresh(item):
        return False
    if not _SHOCK.search(title):
        return False
    if re.search(r'\bincendi\w*\b', title) and not _FIRE_SERIOUS.search(
            title + ' ' + summary):
        return False
    ro = bool(_RO_CONTEXT.search(title) or _RO_CONTEXT.search(summary)
              or _RO_CONTEXT.search(_flat(item.get('source') or ''))
              or is_bucharest(item))
    if re.search(r'\b(aur|psd|pnl|usr|udmr)\b.*\b(dupa|reactioneaza|'
                 r'critica|acuz\w*)\b', title):
        return False  # reacție politică la o alertă, nu știrea de șoc
    if _FOREIGN.search(title) and not _RO_CONTEXT.search(title):
        return False
    if _DEATH.search(title):
        proper = len(re.findall(
            r'\b[A-ZĂÂÎȘȚ][a-zăâîșț]+\s+[A-ZĂÂÎȘȚ][a-zăâîșț]+',
            item.get('title') or '')) > 0
        foreign_person = re.search(
            r'\b(american\w*|britanic\w*|francez\w*|german\w*|'
            r'italian\w*|spaniol\w*|rus\w*|ucrainean\w*|turc\w*|'
            r'maghiar\w*|bulgar\w*|polonez\w*|chinez\w*|japonez\w*|'
            r'indian\w*|brazilian\w*|argentinian\w*|canadian\w*|'
            r'australian\w*|israelian\w*|iranian\w*|egiptean\w*)\b', title)
        # v5.7: legătură explicită cu România în titlu sau rezumat —
        # sursa românească și numele propriu NU mai ajung (decesele
        # vedetelor străine fără legătură cu România ies).
        ro_death = bool(_RO_DEATH_LINK.search(title)
                        or _RO_DEATH_LINK.search(summary)
                        or is_bucharest(item))
        return (proper or bool(_KNOWN_ROLE.search(title))) and \
            not foreign_person and ro_death
    if _ROUTINE_EXCLUDE.search(title) and not re.search(
            r'\b(sabotaj|cutremur|ro-alert|explozie|incendiu|atentat|'
            r'atac|epidemie|virus|cod rosu)\b', title):
        return False
    return ro

def in_category(category, item):
    """Articolul aparține categoriei doar dacă e caracteristic ei."""
    if category == 'bucharest':
        return is_bucharest(item)
    if category == 'breaking':
        return is_breaking_shock_ro(item)
    rule = _CATEGORY_COMPILED.get(category)
    if rule is None:
        return True  # home/breaking/press/trending: generale
    title = _flat(item.get('title') or '')
    if category == 'science' and 'horoscop' in title:
        return False
    if category == 'tech' and re.search(
            r'\b(depozit\w*|logistic\w*|magazin\w*|shop|retail|vanzari|'
            r'comert|livrari|curier\w*|shein|temu|aliexpress|emag|'
            r'marketplace|mall\w*|distributie)\b', title) and not re.search(
            r'\b(inteligenta artificiala|\bia\b|software|aplicati\w*|'
            r'algoritm\w*|securitate cibernetica|atac cibernetic|'
            r'smartphone|procesor|cip\w*|robot\w*|platforma digitala|'
            r'actualizare|functie noua)\b', title):
        return False  # comert/logistica -> Economie, nu Tehnologie
    if rule.search(title):
        # România nu primește știri pur internaționale doar pentru că
        # apar cuvântul „România” într-un context extern minor, și
        # Internațional nu primește politica internă românească.
        if category == 'international' and re.search(
                r'\b(guvernul|parlamentul|presedintele romaniei|'
                r'primaria|judetul|aur|psd|pnl|usr)\b', title) and not re.search(
                r'\b(ue|nato|onu|sua|rusia|ucraina|europa|bruxelles|'
                r'comisia europeana|ambasador)\b', title):
            return False
        return True
    # Strict: doar titlul decide tema. Rezumatul aducea scurgeri
    # (Ungaria în România, Cuba în Alerte) prin mențiuni întâmplătoare.
    return False


def load_news(category):
    q = FEEDS[category]
    params = {'hl': 'ro', 'gl': 'RO', 'ceid': 'RO:ro'}
    if q:
        params['q'] = q
    jobs = [('google', lambda: parse_feed(fetch(
        'https://news.google.com/rss' + ('/search' if q else ''), params)))]
    for name, url in DIRECT_FEEDS.get(category, []):
        jobs.append((name, (lambda n, u: lambda: parse_feed(fetch(u), n))(name, url)))
    results = {}
    with ThreadPoolExecutor(max_workers=3) as ex:
        futs = {ex.submit(fn): name for name, fn in jobs}
        for fut, name in futs.items():
            try:
                results[name] = fut.result()
            except Exception as e:
                print(f'  {category}/{name}: {type(e).__name__}', file=sys.stderr)
    items, seen = [], set()
    # Întâi sursele directe (link + foto reale), apoi Google News.
    for name in [n for n, _ in jobs[1:]] + ['google']:
        for item in results.get(name, []):
            key = norm(item['title'])
            if key not in seen:
                items.append(item)
                seen.add(key)
    items = [x for x in items if in_category(category, x)]
    if category in _CATEGORY_COMPILED or category in ('bucharest', 'breaking'):
        if not items:
            return []  # puține/niciuna e corect; nu păstrăm fișierul vechi
    if not items:
        raise ValueError('All news sources unavailable')
    if category == 'breaking':
        cutoff = (datetime.now(timezone.utc) - timedelta(days=2)).isoformat()
        items = [x for x in items if x['published'] and x['published'] >= cutoff]
    if category == 'trending':
        return dedupe_photos(balance_sources(
            demote_duplicate_stories(items))[:24])
    items = sorted(items, key=lambda x: x['published'] or '', reverse=True)
    # Echilibru între surse: o redacție prolifică nu le îneacă pe celelalte.
    capped, per_source = [], {}
    for item in items:
        if per_source.get(item['source'], 0) >= 30:
            continue
        per_source[item['source']] = per_source.get(item['source'], 0) + 1
        capped.append(item)
    return dedupe_photos(balance_sources(
        demote_duplicate_stories(capped[:100])))


WEATHER_PARAMS = {'latitude': 44.4268, 'longitude': 26.1025,
                  'current': 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day',
                  'daily': 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset',
                  'timezone': 'Europe/Bucharest', 'forecast_days': 7}


def met_code(symbol):
    for key, code in [('thunder', 95), ('snow', 73), ('rain', 63), ('fog', 45),
                      ('partlycloudy', 2), ('cloudy', 3), ('fair', 1), ('clearsky', 0)]:
        if key in symbol:
            return code
    return None


def normalize_met(data):
    series = data['properties']['timeseries']
    zone = ZoneInfo('Europe/Bucharest')
    today = datetime.now(zone).date()
    days = {}
    for point in series:
        dt = datetime.fromisoformat(point['time'].replace('Z', '+00:00')).astimezone(zone)
        if not today <= dt.date() < today + timedelta(days=7):
            continue
        d = point['data']
        t = d['instant']['details'].get('air_temperature')
        if t is None:
            continue
        symbol = (d.get('next_1_hours') or d.get('next_6_hours') or {}).get('summary', {}).get('symbol_code', '')
        days.setdefault(dt.date().isoformat(), []).append((dt.hour, t, met_code(symbol)))
    first = series[0]['data']
    instant = first['instant']['details']
    symbol = (first.get('next_1_hours') or first.get('next_6_hours') or {}).get('summary', {}).get('symbol_code', '')
    daily = {k: [] for k in ['time', 'weather_code', 'temperature_2m_max',
                             'temperature_2m_min', 'precipitation_probability_max']}
    for day, samples in sorted(days.items()):
        daily['time'].append(day)
        daily['weather_code'].append(min(samples, key=lambda x: abs(x[0] - 12))[2])
        daily['temperature_2m_max'].append(max(x[1] for x in samples))
        daily['temperature_2m_min'].append(min(x[1] for x in samples))
        daily['precipitation_probability_max'].append(None)
    if not daily['time'] or instant.get('air_temperature') is None:
        raise ValueError('Missing MET data')
    wind = instant.get('wind_speed')
    return {'source': 'MET Norway / Locationforecast',
            'note': 'Prognoză de rezervă; minimele și maximele sunt calculate din eșantioanele disponibile.',
            'current': {'temperature_2m': instant['air_temperature'],
                        'relative_humidity_2m': instant['relative_humidity'],
                        'apparent_temperature': None,
                        'weather_code': met_code(symbol),
                        'wind_speed_10m': wind * 3.6 if wind is not None else None},
            'daily': daily}


def load_weather():
    try:
        data = json.loads(fetch('https://api.open-meteo.com/v1/forecast', WEATHER_PARAMS))
        if not data.get('current') or not data.get('daily', {}).get('time'):
            raise ValueError('Missing forecast')
        return {**data, 'source': 'Open-Meteo'}
    except Exception as e:
        print(f'  weather/open-meteo: {type(e).__name__}', file=sys.stderr)
    data = json.loads(fetch('https://api.met.no/weatherapi/locationforecast/2.0/compact',
                            {'lat': 44.4268, 'lon': 26.1025},
                            headers={'User-Agent': 'INFO24/3.0 https://info24.onrender.com/'}))
    return normalize_met(data)


def load_fx():
    root = ET.fromstring(fetch('https://curs.bnr.ro/nbrfxrates.xml'))
    cube = root.find('.//{*}Cube')
    if cube is None:
        raise ValueError('No BNR data')
    rates = [{'currency': n.get('currency'), 'rate': float(n.text),
              'multiplier': int(n.get('multiplier', '1'))}
             for n in cube.findall('{*}Rate')]
    if not rates:
        raise ValueError('No rates')
    return {'date': cube.get('date'), 'rates': rates}


def load_crypto():
    data = json.loads(fetch('https://api.coingecko.com/api/v3/simple/price',
                            {'ids': 'bitcoin,ethereum,solana,ripple',
                             'vs_currencies': 'usd,ron',
                             'include_24hr_change': 'true',
                             'include_last_updated_at': 'true'}))
    if not data.get('bitcoin'):
        raise ValueError('No crypto quotes')
    return data


def load_quakes():
    data = json.loads(fetch('https://earthquake.usgs.gov/fdsnws/event/1/query',
                            {'format': 'geojson',
                             'starttime': (datetime.now(timezone.utc) - timedelta(days=7)).date().isoformat(),
                             'minlatitude': 43, 'maxlatitude': 49,
                             'minlongitude': 20, 'maxlongitude': 30,
                             'orderby': 'time', 'limit': 30, 'minmagnitude': 2}))
    return [{'place': x['properties'].get('place'), 'mag': x['properties'].get('mag'),
             'time': x['properties'].get('time'),
             'url': safe_url(x['properties'].get('url'))}
            for x in data['features']]


def write_json(name, data):
    path = DATA / name
    tmp = path.with_suffix('.tmp')
    tmp.write_text(json.dumps({'data': data, 'updated': now(), 'stale': False},
                              ensure_ascii=False, separators=(',', ':')),
                   encoding='utf-8')
    tmp.replace(path)


def build_one(name, loader):
    try:
        data = loader()
        write_json(name, data)
        count = len(data) if isinstance(data, list) else '-'
        print(f'{name}: ok ({count})')
        return data
    except Exception as e:
        keep = 'păstrez fișierul vechi' if (DATA / name).exists() else 'fără fișier'
        print(f'{name}: EȘUAT {type(e).__name__}: {e} ({keep})', file=sys.stderr)
        return None



def select_top_items(home, count=8, window=18):
    """„Top știri acum” NU repetă „Ultimele știri”: Ultimele își păstrează
    primele `window` carduri (echilibrate/dedupate), iar Topul alege
    următoarele titluri distincte — fără același URL, titlu sau același
    eveniment ca în primele `window` și fără duplicate între ele."""
    excluded = home[:window]
    excluded_urls = {x.get('url') for x in excluded}
    excluded_titles = {norm(x['title']) for x in excluded}
    picked = []
    for item in home[window:]:
        if len(picked) >= count:
            break
        if item.get('url') in excluded_urls or \
                norm(item['title']) in excluded_titles:
            continue
        if any(same_event_top(item, seen) for seen in excluded + picked):
            continue
        picked.append(item)
    return picked

def main():
    DATA.mkdir(parents=True, exist_ok=True)
    tasks = [(f'news-{cat}.json', (lambda c: lambda: load_news(c))(cat))
             for cat in FEEDS]
    tasks += [('weather.json', load_weather), ('fx.json', load_fx),
              ('crypto.json', load_crypto), ('quakes.json', load_quakes),
              # Meciuri/bursă cereau chei API pe server; static rămân neconfigurate.
              ('matches.json', lambda: {'configured': False, 'matches': []}),
              ('stocks.json', lambda: {'configured': False, 'quotes': []})]
    results = {}
    with ThreadPoolExecutor(max_workers=4) as ex:
        futs = {ex.submit(build_one, name, fn): name for name, fn in tasks}
        for fut, name in futs.items():
            results[name] = fut.result()

    home = results.get('news-home.json')
    if home is None and (DATA / 'news-home.json').exists():
        home = json.loads((DATA / 'news-home.json').read_text(encoding='utf-8'))['data']
    if home:
        build_one('digest.json', lambda: {
            'items': home[:8],
            'top': select_top_items(home),
            'method': 'Selecție automată de titluri (fără AI generativ).',
            'note': 'Sinteza folosește doar titlurile RSS. Citește articolele originale pentru context.'})
    print('Build static terminat.')


if __name__ == '__main__':
    main()
