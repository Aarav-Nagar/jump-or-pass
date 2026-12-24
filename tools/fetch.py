"""Download wikitext for championship high jump and pole vault pages from Wikipedia (CC BY-SA 4.0)."""
import json, pathlib, time, urllib.error, urllib.parse, urllib.request
OUT = pathlib.Path(__file__).parent.parent / 'data' / 'raw'; OUT.mkdir(parents=True, exist_ok=True)
D = '–'
T = []
for sex in ("Men's", "Women's"):
    for ev in ('high jump', 'pole vault'):
        for y in range(1984, 2025, 4): T.append(f'Athletics at the {y} Summer Olympics {D} {sex} {ev}')
        for y in [1983, 1987, *range(1991, 2020, 2), 2022, 2023, 2025]: T.append(f'{y} World Championships in Athletics {D} {sex} {ev}'); T.append(f'{y} World Athletics Championships {D} {sex} {ev}')
        for y in [*range(1985, 2005, 2), 2004, 2006, 2008, 2010, 2012, 2014, 2016, 2018, 2022, 2024, 2025, 2026]:
            T.append(f'{y} IAAF World Indoor Championships {D} {sex} {ev}'); T.append(f'{y} World Athletics Indoor Championships {D} {sex} {ev}')
        for y in [1986, 1990, 1994, 1998, 2002, 2006, 2010, 2012, 2014, 2016, 2018, 2022, 2024, 2026]: T.append(f'{y} European Athletics Championships {D} {sex} {ev}')
        for y in range(1985, 2026): T.append(f'{y} European Athletics Indoor Championships {D} {sex} {ev}')
        for y in range(1986, 2027, 4): T.append(f'Athletics at the {y} Commonwealth Games {D} {sex} {ev}')
seen = {}
for i in range(0, len(T), 25):
    q = urllib.parse.urlencode(dict(action='query', prop='revisions', rvprop='content|ids', rvslots='main', format='json', formatversion=2, redirects=1, titles='|'.join(T[i:i + 25])))
    for wait in (4, 10, 20, 40):
        try:
            r = json.load(urllib.request.urlopen(urllib.request.Request('https://en.wikipedia.org/w/api.php?' + q + '&maxlag=5', headers={'User-Agent': 'pass-height/0.1 (student research script)'}), timeout=60)); break
        except urllib.error.HTTPError as e:
            print(e.code, dict(e.headers).get('Retry-After') or dict(e.headers).get('retry-after'), flush=True)
            if e.code != 429: raise
            time.sleep(int(e.headers.get('Retry-After') or wait))
    else: raise SystemExit('still rate limited')
    for p in r['query']['pages']:
        if 'revisions' in p: seen[p['title']] = dict(rev=p['revisions'][0]['revid'], text=p['revisions'][0]['slots']['main']['content'])
    (OUT / 'pages.json').write_text(json.dumps(seen, ensure_ascii=False), encoding='utf-8')
    print(i, len(seen), flush=True); time.sleep(2)
print(len(T), 'asked', len(seen), 'found')
