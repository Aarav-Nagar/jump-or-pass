"""Turn the saved wikitext into attempts. Keeps only rows that obey the rules of the event."""
import collections, json, pathlib, re, sys
ROOT = pathlib.Path(__file__).parent.parent

def clean(c):
    c = re.sub(r'<ref[^>]*/>|<ref.*?</ref>|<!--.*?-->|<br\s*/?>', ' ', c, flags=re.S)
    c = re.sub(r'\{\{(?:nowrap|small|center)\|([^{}]*)\}\}', r'\1', c, flags=re.I)
    c = re.sub(r'\{\{sortname\|([^|}]*)\|([^|}]*)[^}]*\}\}', r'\1 \2', c, flags=re.I)
    c = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', c)
    c = re.sub(r"\{\{[^{}]*\}\}|<[^>]+>|'''?", ' ', c)
    return c.replace('&nbsp;', ' ').replace('&ndash;', '-').strip()

def grid(tab):
    """Rows of cells, with rowspans and colspans filled in."""
    rows, hold = [], {}
    for chunk in re.split(r'\n\|-[^\n]*', tab)[0:]:
        cells = []
        for line in chunk.split('\n')[0:]:
            if line[:1] not in '|!' or line[:2] in ('|}', '|+') or not line: continue
            for c in re.split(r'\|\||!!' if line[0] == '!' else r'\|\|', line[1:]): cells.append(c)
        if not cells: continue
        out, col = [], 0
        for c in cells:
            while hold.get(col, (0, ''))[0] > 0: n, v = hold[col]; hold[col] = (n - 1, v); out.append(v); col += 1
            m = re.match(r'^((?:\s*[\w-]+\s*=\s*(?:"[^"]*"|[^|\s"]+)\s*;?)+)\|(?!\|)(.*)$', c, flags=re.S)
            at, v = (m.group(1), clean(m.group(2))) if m else ('', clean(c))
            rs = re.search(r'rowspan\s*=\s*"?(\d+)', at); cs = re.search(r'colspan\s*=\s*"?(\d+)', at)
            for _ in range(int(cs.group(1)) if cs else 1):
                if rs: hold[col] = (int(rs.group(1)) - 1, v)
                out.append(v); col += 1
        while hold.get(col, (0, ''))[0] > 0: n, v = hold[col]; hold[col] = (n - 1, v); out.append(v); col += 1
        rows.append(out)
    return rows

def cell(v):
    v = v.strip().lower().replace('–', '-').replace('−', '-').replace('—', '-').replace('0', 'o').replace('х', 'x').replace(' ', '')
    return v if re.fullmatch(r'-?|x{0,2}o|x{1,3}-*|x{1,2}r|r', v) else None

def legal(cells, hs, best):
    """Returns the attempts [(height index, attempt at this height, made)] or None if the row breaks a rule."""
    miss, out, top, done = 0, [], None, False
    for i, v in enumerate(cells):
        if v == '' : 
            continue
        if done: return None
        n = v.count('x')
        for k in range(n):
            if miss >= 3: return None
            out.append((i, k + 1, 0)); miss += 1
        if v.endswith('o'):
            if miss >= 3: return None
            out.append((i, n + 1, 1)); miss = 0; top = hs[i]
        if miss >= 3 or 'r' in v: done = True
    if best is not None and top is not None and abs(best - top) > .001: return None
    if best is not None and top is None: return None
    return out

def main():
    pages = json.loads((ROOT / 'data/raw/pages.json').read_text(encoding='utf-8')); rounds, why = [], collections.Counter()
    for title, p in pages.items():
        ev = 'HJ' if 'high jump' in title else 'PV'; sex = 'W' if 'omen' in title else 'M'; year = int(re.search(r'(19|20)\d\d', title).group())
        for m in re.finditer(r'\{\|.*?\n\|\}', p['text'], flags=re.S):
            g = grid(m.group()); hi = next((i for i, r in enumerate(g) if sum(bool(re.fullmatch(r'\d[.,]\d\d', x)) for x in r) >= 3), None)
            if hi is None: continue
            head = g[hi]; H = [i for i, x in enumerate(head) if re.fullmatch(r'\d[.,]\d\d', x)]; hs = [float(head[i].replace(',', '.')) for i in H]
            if hs != sorted(set(hs)): why['heights out of order'] += 1; continue
            low = [x.lower() for x in head]; ath = next((i for i, x in enumerate(low) if re.search('athlete|name', x)), None)
            rc = next((i for i, x in enumerate(low) if re.search('height|result|mark|best', x)), None)
            if ath is None: why['no athlete column'] += 1; continue
            heads = [x.group(1).lower() for x in re.finditer(r'==+\s*(.*?)\s*==+', p['text'][:m.start()])]; rd = 'Q' if heads and re.search('qual|group', heads[-1]) else 'F'
            rows = []
            for r in g[hi + 1:]:
                if len(r) <= max(H): r = r + [''] * (max(H) + 1 - len(r)); short = True
                cs = [cell(r[i]) for i in H]
                if None in cs: why['unreadable cell'] += 1; continue
                if not any('o' in c or 'x' in c for c in cs): why['no attempts'] += 1; continue
                b = re.search(r'\d[.,]\d\d', r[rc]) if rc is not None and rc < len(r) else None; b = float(b.group().replace(',', '.')) if b else None
                a = legal(cs, hs, b)
                if a is None: why['breaks a rule'] += 1; continue
                rows.append(dict(name=r[ath], cells=cs, att=a, best=b)); why['kept'] += 1
            if len(rows) >= 25: rd = 'Q'                                  # no final had this many; the page's heading was missed
            if len(rows) >= 3 and not any(q['title'] == title and q['heights'] == hs and q['rows'] == rows for q in rounds):
                rounds.append(dict(title=title, rev=p['rev'], ev=ev, sex=sex, year=year, round=rd, heights=hs, rows=rows))
    (ROOT / 'data/rounds.json').write_text(json.dumps(rounds, ensure_ascii=False), encoding='utf-8')
    n = sum(len(x['att']) for r in rounds for x in r['rows']); print(dict(why)); print(len(rounds), 'rounds', sum(len(r['rows']) for r in rounds), 'rows', n, 'attempts')
    for e in ('HJ', 'PV'):
        c = collections.defaultdict(lambda: [0, 0])
        for r in rounds:
            if r['ev'] == e:
                for x in r['rows']:
                    for i, k, ok in x['att']: c[k][0] += ok; c[k][1] += 1
        print(e, {k: (round(a / b, 3), b) for k, (a, b) in c.items()})
if __name__ == '__main__': main()
