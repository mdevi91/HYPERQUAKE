#!/usr/bin/env python3
"""What the players did with the weapons and the waves, as a help for balancing.
   python3 stats.py                     fetches what the server has collected, and sums it up
   --save file                          keeps what was fetched, one line of JSON for each entry
   --file file                          sums up a saved file, without asking the server
   --days 14                            only the last two weeks
   --version a69cd14508                 only one version of the game (the first characters are enough)
   --url, --key                         as for deploy.py
The marks are only there to point at something. Weapons are meant to be different from each other: whether one is fun, the players have to say."""
import argparse, collections, gzip, json, math, re, time
from statistics import median

from deploy import KEY, address, fetch

ENOUGH = 10                            # minutes in the hand, or pickups, before a weapon gets a mark
MODES = {'dm': 'Deathmatch', 'tdm': 'Team deathmatch, garage', 'dom': 'Dominion', 'ctf': 'Capture the generator', 'zom': 'Zombies', 'alp': 'Team deathmatch, factory',
         'sece': 'Deathmatch, Seceda', 'rack': 'Deathmatch, data centre', 'pyr': 'Deathmatch, earth pyramids', 'sub': 'Deathmatch, substation', 'high': 'Deathmatch, skyscraper', 'hydro': 'Deathmatch, hydro plant',
         'rail': 'Team deathmatch, station', 'port': 'Team deathmatch, port', 'span': 'Team deathmatch, sky bridge', 'laas': 'Dominion, Laas', 'fort': 'Capture the generator, Franzensfeste', 'prags': 'Zombies, Pragser Wildsee', 'fab': 'Deathmatch, charger factory',
         'rush': 'Plug & Charge, charging hub', 'old': 'Plug & Charge, old town', 'park': 'Dominion, parking tower', 'pit': 'Dominion, race track', 'tube': 'Capture the generator, tunnel', 'cspan': 'Capture the generator, sky bridge',
         'shop': 'Zombies, showroom', 'kino': 'Zombies, drive-in cinema',
         'city': 'Plug & Charge, city grid', 'toll': 'Plug & Charge, toll station', 'mebo': 'Plug & Charge, MeBo', 'drive': 'Dominion, drive-in', 'junk': 'Deathmatch, junkyard', 'garden': 'Capture the generator, city park',
         'gard': 'Plug & Charge, Gardena Pass', 'stel': 'Capture the generator, Stelvio', 'sattel': 'Dominion, Staller Sattel', 'resch': 'Zombies, Reschensee', 'sella': 'Deathmatch, Stone City', 'mendel': 'Team deathmatch, Mendola'}
RACES = {'race': 'dm', **{'r' + m: m for m in ('sece', 'rack', 'pyr', 'sub', 'high', 'hydro', 'fab', 'junk', 'sella')}}    # the firmware race runs on the maps of the deathmatch
MODES.update({r: MODES[m].replace('Deathmatch', 'Firmware race') for r, m in RACES.items()})
NIGHTS = {'night': 'rush', **{'n' + m: m for m in ('old', 'city', 'toll', 'mebo', 'gard')}}    # the night shift runs on the maps of plug & charge
MODES.update({n: MODES[m].replace('Plug & Charge', 'Night shift') for n, m in NIGHTS.items()})
ZOMBIES = ('zom', 'prags', 'shop', 'kino', 'resch', *NIGHTS)    # everybody together against Teslas
LEVELS = ('Easy', 'Normal', 'Hard', 'Expert')
WHO = {'z': 'Tesla', 'Z': 'big Tesla', 'B': 'the pump', 'K': 'drum', 'b': 'bot', 'p': 'person', 's': 'themself', 'e': 'nobody'}


# ---------- anybody can send entries to the server, so nothing in them is taken for granted ----------
def clean(s):
    return re.sub(r'[^\w .,:;()+/-]', '', str(s))[:40].strip()


def num(v, top=1e7):
    return min(top, max(0, v)) if isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) else 0


def table(e, name, size):
    """{key: [numbers]} of an entry, whatever it really holds."""
    d = e.get(name)
    return {clean(k): [num(x) for x in v[:size]] for k, v in d.items() if isinstance(v, list) and len(v) >= size} if isinstance(d, dict) else {}


def pair(e, name):
    v = e.get(name)
    return [num(v[0], 1e4), num(v[1], 1e4)] if isinstance(v, list) and len(v) >= 2 else [0, 0]


def read(text, days, version):
    out, since = [], time.time() - days * 86400 if days else 0
    for line in text.split('\n'):
        try:
            l = json.loads(line)
            if isinstance(l, dict) and isinstance(l.get('e'), dict) and num(l.get('t'), 1e11) >= since and str(l.get('v')).startswith(version):
                out.append(l)
        except (ValueError, RecursionError):
            pass
    return out


# ---------- tables ----------
def show(title, head, rows, note=''):
    if not rows:
        return
    rows = [[str(c) for c in r] for r in rows]
    wide = [max(len(r[i]) for r in [head] + rows) for i in range(len(head))]
    print('\n%s\n%s' % (title, '-' * len(title)))
    for r in [head] + rows:
        print('  '.join(c.ljust(w) if i == 0 or head[i] in ('', 'Weapon') else c.rjust(w) for i, (c, w) in enumerate(zip(r, wide))).rstrip())
    if note:
        print(note)


def clock(s):
    return '%d:%02d' % (s // 60, s % 60)


def share(a, b):
    return '%d%%' % round(100 * a / b) if b else '-'


class Weapon:
    def __init__(self):
        self.held = self.lay = self.took = self.left = self.dmg = self.own = self.kills = self.shots = self.hits = self.alts = 0


def weapons(parts, title, prey):
    """Only what people do. Bots aim differently, so they are left out here."""
    W, kind = collections.defaultdict(Weapon), {}
    for l in parts:
        e = l['e']
        for k, v in table(e, 'held', 1).items():
            W[k].held += v[0]
        for k, v in table(e, 'lay', 1).items():
            t, _, n = k.partition(': ')
            kind[n] = t
            W[n].lay += v[0]
        for k, v in table(e, 'alts', 1).items():
            W[k].alts += v[0]
        for name, what in (('got', 'took'), ('gone', 'left'), ('shots', 'shots')):
            for k, v in table(e, name, 1).items():
                if k.startswith('p '):
                    setattr(W[k[2:]], what, getattr(W[k[2:]], what) + v[0])
        for k, v in table(e, 'dmg', 3).items():
            by, n, to = k[:1], k[2:-2], k[-1:]
            if by == 'p' and to in prey:
                W[n].dmg += v[0]
                W[n].hits += v[1]
                W[n].kills += v[2]
            elif by == 's' and to == 'p':
                W[n].own += v[0]
    W = {n: w for n, w in W.items() if w.held or w.took or w.lay or n in kind}
    rate = {n: w.dmg / w.held * 60 for n, w in W.items() if w.held >= 60}
    usual = median(rate.values()) if rate else 0
    takes = [w.lay / w.took for w in W.values() if w.took]
    stay = median([w.held / w.took for w in W.values() if w.took] or [0])
    wait = median(takes) if takes else 0
    rows = []
    for n, w in sorted(W.items(), key=lambda q: (kind.get(q[0], ''), -q[1].held)):
        marks = []
        if w.held >= ENOUGH * 60 and usual:
            if rate[n] > 2 * usual:
                marks.append('hits twice as hard as usual')
            elif rate[n] < usual / 2:
                marks.append('does little')
        if w.lay >= ENOUGH * 60 and (not w.took or wait and w.lay / w.took > 3 * wait):
            marks.append('people leave it')
        if w.took >= ENOUGH:
            if w.held / w.took < stay / 3:
                marks.append('hardly used after it was taken')
            if w.left / w.took > .6:
                marks.append('soon swapped for another')
        if w.alts >= 5 and w.alts > (w.shots - w.alts) * 2:
            marks.append('mostly used for its right click')
        if w.own > w.dmg * .5 and w.own > 300:
            marks.append('hurts its owner a lot')
        few = '' if w.held >= ENOUGH * 60 or w.took >= ENOUGH or w.lay >= ENOUGH * 60 else '(few data)'
        rows.append([kind.get(n, ''), n, clock(w.held), round(w.took), clock(w.lay / w.took) if w.took else '-' if not w.lay else 'never', clock(w.held / w.took) if w.took else '-', round(rate[n]) if n in rate else '-',
                     '%.1f' % (w.kills / w.held * 60) if w.held >= 60 else '-', round(w.shots), round(w.alts), round(w.own), ', '.join(marks) or few])
    show(title, ['Type', 'Weapon', 'In hand', 'Taken', 'Lies there', 'Held each', 'Damage/min', 'Kills/min', 'Shots', 'Right click', 'Own damage', ''], rows,
         'In hand, lies there: minutes:seconds. Lies there: until somebody takes it. Right click: how often it did something; some of these are shots too. Damage that comes later, from a virus or a trap, counts although the weapon is no longer in the hand.')


def waves(L, title='Waves', word='Wave'):
    by = collections.defaultdict(list)
    for l in L:
        by[int(num(l['e'].get('n'), 99))].append(l['e'])
    rows, before = [], None
    for n in sorted(by):
        q = by[n]
        people, sec = sum(num(e.get('people'), 64) + num(e.get('bots'), 64) for e in q), sum(num(e.get('sec'), 1e5) for e in q)
        downs, lost = sum(sum(pair(e, 'downs')) for e in q) / max(1, people), sum(e.get('end') == 'overrun' for e in q)
        marks = []
        if len(q) >= 5:
            if lost / len(q) > .5:
                marks.append('more than half end here')
            if before is not None and downs > before + .4:
                marks.append('a big step up')
            elif before is not None and downs < before - .4:
                marks.append('easier than the one before')
            before = downs
        rows.append(['%d%s' % (n, ', boss' if any('left' in e for e in q) else ''), len(q), '%.1f' % (people / len(q)), clock(sec / len(q)), '%.2f' % downs, share(lost, len(q)), ', '.join(marks) or ('' if len(q) >= 5 else '(few data)')])
    show(title, [word, 'Played', 'Players', 'Length', 'Downs each', 'Lost', ''], rows, 'Players includes bots. Downs each: how often one player went down in that wave.')
    left = [(num(e.get('left'), 100), num(e.get('sec'), 1e5), e.get('end')) for q in by.values() for e in q if 'left' in e]
    if left:
        won = [s for _, s, end in left if end != 'overrun']
        print('\nThe pump: %d fights, %d won%s%s' % (len(left), len(won), ', waves with it took %s on average' % clock(sum(won) / len(won)) if won else '',
              ', %d%% of it left when lost' % round(sum(a for a, _, end in left if end == 'overrun') / (len(left) - len(won))) if len(left) > len(won) else ''))


def dangers(parts, title):
    D, downs = collections.defaultdict(lambda: [0, 0]), 0
    for l in parts:
        downs += num(l['e'].get('downs'), 1e4)
        for k, v in table(l['e'], 'dmg', 3).items():
            if k[-1:] == 'p':
                q = D[WHO.get(k[:1], '?') + ': ' + k[2:-2]]
                q[0] += v[0]
                q[1] += v[2]
    total = sum(v[0] for v in D.values())
    show(title, ['By', 'Damage', 'Share', 'Downs'], [[k, round(v[0]), share(v[0], total), round(v[1])] for k, v in sorted(D.items(), key=lambda q: -q[1][0])[:12]])


def chargers(parts):
    M = collections.defaultdict(lambda: [0, 0, 0, 0])
    for l in parts:
        e, q = l['e'], M[clean(l['e'].get('m'))]
        for i, v in enumerate((num(e.get('sec'), 1e5), *pair(e, 'kills'), num(e.get('downs'), 1e4))):
            q[i] += v
    show('Chargers people play', ['Charger', 'Played', 'Frags', 'Teslas', 'Downs', 'Downs/min'], [[k, clock(v[0]), round(v[1]), round(v[2]), round(v[3]), '%.2f' % (v[3] / v[0] * 60) if v[0] else '-'] for k, v in sorted(M.items(), key=lambda q: -q[1][0])])


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    for a in ('--save', '--file', '--url'):
        p.add_argument(a)
    p.add_argument('--days', type=float, default=0)
    p.add_argument('--version', default='')
    p.add_argument('--key', default=KEY)
    a = p.parse_args()
    if a.file:
        with open(a.file, encoding='utf-8', errors='replace') as h:
            text = h.read()
    else:
        text = gzip.decompress(fetch(address(a.url), 'stats', a.key)).decode('utf-8', 'replace')
    if a.save:
        with open(a.save, 'w', encoding='utf-8') as h:
            h.write(text)
    L = read(text, a.days, a.version)
    if not L:
        return print('Nothing collected yet.' if not text.strip() else 'Nothing in there that fits.')
    kinds = collections.defaultdict(list)
    for l in L:
        kinds[l['e'].get('k') if l['e'].get('k') in ('part', 'wave', 'match', 'broken') else '?'].append(l)
    parts, when = kinds['part'], [num(l.get('t'), 1e11) for l in L]
    day = lambda t: time.strftime('%d %b %Y', time.localtime(t))
    print('%s to %s: %d games, %.1f hours of play (every player counted), versions %s' % (day(min(when)), day(max(when)), len({(clean(l.get('r')), num(l['e'].get('rd'))) for l in L}), sum(num(l['e'].get('sec'), 1e5) for l in parts) / 3600, ', '.join(sorted({clean(l.get('v')) for l in L}))))
    zom = [l for l in parts if l['e'].get('mode') in ZOMBIES]
    pvp = [l for l in parts if l['e'].get('mode') not in ZOMBIES]
    free = [l for l in pvp if l['e'].get('mode') not in RACES]    # in a race nobody chooses a weapon, so it says nothing about which one people like
    for lv in range(len(LEVELS)):
        W = [l for l in kinds['wave'] if num(l['e'].get('lv', 1), 3) == lv]
        waves([l for l in W if l['e'].get('mode') not in NIGHTS], 'Waves, ' + LEVELS[lv])
        waves([l for l in W if l['e'].get('mode') in NIGHTS], 'Night shift, ' + LEVELS[lv], 'Hour')
        nights([l['e'] for l in W if l['e'].get('mode') in NIGHTS and num(l['e'].get('of'), 999)], LEVELS[lv])
    weapons(zom, 'Weapons against Zombies', 'zZB')
    weapons(free, 'Weapons against each other', 'pb')
    dangers(zom, 'What hurts people in Zombies')
    dangers(pvp, 'What hurts people in the other modes')
    chargers(parts)
    results(parts)
    faults(kinds['broken'])
    M = collections.defaultdict(list)
    for l in kinds['match']:
        M[clean(l['e'].get('mode'))].append(l['e'])
    show('Matches', ['Mode', 'Played', 'Length', 'People', 'Won by'], [[MODES.get(m, m), len(q), clock(sum(num(e.get('sec'), 1e5) for e in q) / len(q)), '%.1f' % (sum(num(e.get('people'), 64) for e in q) / len(q)),
         ', '.join('%s %d' % (k or '-', n) for k, n in collections.Counter(winner(e) for e in q).most_common())] for m, q in M.items()])


def nights(L, level):
    """How far each night shift came: its last hour says so."""
    last = {}
    for e in sorted(L, key=lambda e: num(e.get('n'), 99)):
        last[(clean(e.get('mode')), num(e.get('rd')))] = e
    by = collections.defaultdict(list)
    for (m, _), e in last.items():
        by[m].append(e)
    show('How the nights ended, ' + level, ['Map', 'Nights', 'Won', 'Cars full', 'Last hour'], [[MODES.get(m, m), len(q), share(sum(num(e.get('cars'), 999) >= num(e.get('of'), 999) for e in q), len(q)),
         '%.0f %%' % (100 * sum(num(e.get('cars'), 999) / max(1, num(e.get('of'), 999)) for e in q) / len(q)), '%.1f' % (sum(num(e.get('n'), 99) for e in q) / len(q))] for m, q in by.items()])


def results(parts):
    """What came of the weapons that do not always do the same."""
    C = collections.Counter()
    for l in parts:
        for k, v in table(l['e'], 'more', 1).items():
            C[k] += v[0]
    G = collections.defaultdict(list)
    for k, n in C.items():
        a, _, b = k.partition(': ')
        G[a].append((n, b))
    show('What came of it', ['Weapon', 'Times', ''], [[a, round(sum(n for n, _ in q)), ', '.join('%s %d %%' % (b, n / max(1, sum(n for n, _ in q)) * 100 + .5) for n, b in sorted(q, reverse=True))] for a, q in sorted(G.items())])


def faults(L):
    C = collections.Counter(tuple(clean(l['e'].get(k)) for k in ('mode', 'who', 'what', 'hit', 'shot', 'hand')) for l in L)
    show('Broken positions, a fault in the game', ['Mode', 'Who', 'What', 'Last damage', 'Last shot', 'In hand', 'Times'], [[*k, n] for k, n in C.most_common(20)])


def winner(e):
    """The team, or else the charger of whoever came first."""
    if e.get('end'):
        return clean(e['end'])
    r = e.get('rows')
    r = r[0] if isinstance(r, list) and r and isinstance(r[0], list) and len(r[0]) > 1 else ['', '']
    return (clean(r[1]) + (' (bot)' if r[0] == 'b' else ''))


if __name__ == '__main__':
    main()
