#!/usr/bin/env python3
"""What happened on the server: starts, uploads, games, pages that were cut off, faults in the server or in somebody's page.
   python3 logs.py                      the last day, summed up
   --hours 2                            another span, 0 for everything there is
   --lines 200                          how many of the last lines to show, 0 for none
   --faults                             only what went wrong, every line of it
   --save file, --file file             keep what was fetched, or read such a file without asking the server
   --url, --key                         as for deploy.py
Times are those of this computer. Pages and games have random words in place of names, the same ones as in the statistics.
What a page reports about itself is text from outside: anybody can send it."""
import argparse, calendar, collections, re, time

from deploy import KEY, address, fetch

LINE = re.compile(r'(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ) (.*)\Z')
WRONG = re.compile(r'fault in|refused|could not|sent too much|sent something wrong|held up for \d+ ms\Z|silent for|more lines left out|connection lost')
STATUS = re.compile(r'status: (\d+) pages, (\d+) games, (\d+) MB of memory, ([\d.]+) % of a processor, ([\d.]+) KB/s in, ([\d.]+) KB/s out, held up for (\d+) ms')


def read(text, hours):
    """[(seconds, text)], without anything a terminal would act on."""
    out, first = [], time.time() - hours * 3600 if hours else 0
    for line in text.split('\n'):
        m = LINE.match(re.sub(r'[^ -~]', '', line))
        if m:
            try:
                t = calendar.timegm(time.strptime(m[1], '%Y-%m-%dT%H:%M:%SZ'))
            except ValueError:
                continue
            if t >= first:
                out.append((t, m[2]))
    return out


def clock(t):
    return time.strftime('%d %b %H:%M:%S', time.localtime(t))


def alike(text):
    """The same fault in another page, or for another number of seconds, is the same fault."""
    return re.sub(r'\b[0-9a-f]{8}\b', '*', re.sub(r'after \d+ s, \d+ still in it', 'left', re.sub(r'\d+ ms', '* ms', text)))


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--hours', type=float, default=24)
    p.add_argument('--lines', type=int, default=30)
    p.add_argument('--faults', action='store_true')
    for a in ('--save', '--file', '--url'):
        p.add_argument(a)
    p.add_argument('--key', default=KEY)
    a = p.parse_args()
    if a.file:
        with open(a.file, encoding='utf-8', errors='replace') as h:
            text = h.read()
    else:
        text = fetch(address(a.url), 'log', a.key).decode('utf-8', 'replace')
    if a.save:
        with open(a.save, 'w', encoding='utf-8') as h:
            h.write(text)
    L = read(text, a.hours)
    if not L:
        return print('Nothing in the log for that time.')
    wrong = [(t, x) for t, x in L if WRONG.search(x)]
    if a.faults:
        return print('\n'.join('%s  %s' % (clock(t), x) for t, x in wrong) or 'Nothing went wrong.')
    print('%s to %s, %d lines' % (clock(L[0][0]), clock(L[-1][0]), len(L)))
    S = [(t, [float(v) for v in m.groups()]) for t, x in L for m in [STATUS.match(x)] if m]
    if S:
        t, v = S[-1]
        print('Last status, %s: %d pages, %d games, %d MB of memory' % (clock(t), v[0], v[1], v[2]))
        top = [max(v[i] for _, v in S) for i in range(7)]
        print('Most at once: %d pages, %d games, %d MB of memory, %.1f %% of a processor, %.0f KB/s out. Longest time everything had to wait: %d ms' % (top[0], top[1], top[2], top[3], top[5], top[6]))
    count = lambda what: sum(what in x for _, x in L)
    print('Started %d times, %d new versions, %d games, %d times somebody began to play' % (
        count('started: port'), count('new version '), len({m[1] for _, x in L for m in [re.search(r'plays in game (\w+)', x)] if m}), count(' plays in game ')))
    G = collections.defaultdict(list)
    for t, x in wrong:
        G[alike(x)].append(t)
    print('\nWhat went wrong\n---------------' if G else '\nNothing went wrong.')
    for x, q in sorted(G.items(), key=lambda g: -len(g[1]))[:25]:
        print('%4d x  %s  %s' % (len(q), clock(q[-1]), x))
    if a.lines > 0:
        print('\nLast lines\n----------')
        for t, x in L[-a.lines:]:
            print('%s  %s' % (clock(t), x))


if __name__ == '__main__':
    main()
