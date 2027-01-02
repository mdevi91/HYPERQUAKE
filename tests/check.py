#!/usr/bin/env python3
"""The quick check: do the documents agree with the code, and is there nothing in here that must not be?
   python3 tests/check.py              prints what is wrong, and ends with an error if something is
   python3 tests/check.py --start      for the beginning of a session: says nothing when all is well
   python3 tests/check.py --commit     for the hook before a command: only looks when it is a commit, and stops it if something is wrong
Needs Python 3.8 and git. With Node it also reads the scripts, with PyYAML it also runs the validator of the Open Knowledge Format."""
import ast, collections, importlib.util, json, os, re, shutil, subprocess, sys, tempfile

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COPIED = ('.claude/skills/okf-generate/', '.claude/skills/okf-consume/')   # not ours, see docs/okf_conformance.md
TEXT = ('.html', '.js', '.mjs', '.py', '.md', '.json', '.txt', '.service', '.yml', '.yaml', '')
wrong = []


def run(*args, **more):
    return subprocess.run(args, cwd=REPO, capture_output=True, text=True, **more)


def read(f):
    with open(os.path.join(REPO, f), encoding='utf-8') as h:
        return h.read()


def files():
    out = run('git', 'ls-files', '--cached', '--others', '--exclude-standard').stdout.split('\n')
    return [f for f in out if f and os.path.isfile(os.path.join(REPO, f))]


def documents(all_files, page, code):
    """Frontmatter, links, and everything a document names."""
    docs = [f for f in all_files if f.endswith('.md') and not f.startswith(COPIED)]
    names = set(re.findall(r'\bfunction (\w+)|\b(\w+)=(?:\([^()]*\)|\w+)=>|\bdef (\w+)', code))
    names = {n for group in names for n in group if n} | set(re.findall(r'(?:const|let|,)\s*\[?(\w+)\]?\s*=', code))
    for f in docs:
        text, here = read(f), os.path.dirname(f)
        if f.startswith('docs/') and os.path.basename(f) not in ('index.md', 'log.md'):
            front = re.match(r'---\n(.*?)\n---\n', text, re.S)
            for key in ('type', 'title', 'description', 'tags', 'generated'):
                if not front or not re.search(r'^%s: *\S' % key, front[1], re.M):
                    wrong.append('%s: has no %s' % (f, key))
            index = os.path.join(here, 'index.md')
            if index not in all_files or '(%s)' % os.path.basename(f) not in read(index):
                wrong.append('%s: does not list %s' % (index, os.path.basename(f)))
        plain = re.sub(r'```.*?```', '', text, flags=re.S)
        for target in re.findall(r'\]\(([^)\s#]+)', re.sub(r'`[^`\n]*`', '', plain)):
            if not re.match(r'\w+:', target) and not os.path.exists(os.path.join(REPO, here, target)):
                wrong.append('%s: links to %s, which is not there' % (f, target))
        for word in set(re.findall(r'`([^`\n]+)`', plain)):
            call = re.match(r'([A-Za-z_]\w*)\(\)$', word)
            if call and call[1] not in names:
                wrong.append('%s: names %s, which is not in the code' % (f, word))
            elif re.match(r'[A-Z][A-Z0-9]{2,}$', word) and not re.search(r'\b%s\b' % word, code):
                wrong.append('%s: names %s, which is not in the code' % (f, word))
            elif re.match(r'(docs|server|public|tests|\.claude)/[\w./-]+$', word) and not os.path.exists(os.path.join(REPO, word)) and run('git', 'check-ignore', '-q', word).returncode:
                wrong.append('%s: names %s, which is not there' % (f, word))
    # lists that have to be complete
    part = lambda a, b: page[page.index(a):page.index(b, page.index(a))]
    for what, doc, L in (('weapon', 'docs/weapons.md', re.findall(r"\{n:'([^']+)'", part('const GUNS=[', '\nconst '))),
                         ('mode', 'docs/overview.md', re.findall(r"^ (\w+):\{n:'", part('const MODES={', '\n// Boxes'), re.M)),
                         ('part', 'docs/code-map.md', [h.split(':')[0].strip() for h in re.findall(r'^// -{10} (.+?) -{10}', page, re.M)]),
                         ('address', 'docs/server.md', re.findall(r"'(/(?:deploy|play))'|^FETCH = \{'(/\w+)'|\), '(/\w+)': \('hyper", read('server/server.py'), re.M))):
        text = read(doc)
        L = [''.join(x) if isinstance(x, tuple) else x for x in L]
        if not L:
            wrong.append('tests/check.py: finds no %s in the code any more' % what)
        for x in dict.fromkeys(L):
            if ('`%s`' % x if what in ('mode', 'address') else '| %s |' % x) not in text:
                wrong.append('%s: says nothing about the %s "%s"' % (doc, what, x))
    return docs


def game(page):
    """What the browser would not complain about."""
    script = page[page.rindex('<script>') + 8:page.rindex('</script>')]
    for name, n in collections.Counter(re.findall(r'^(?:async )?function (\w+)\(', script, re.M)).items():
        if n > 1:
            wrong.append('public/index.html: there are %d functions called %s, and the last one replaces the others' % (n, name))
    if 'globalThis.hq=' in page:
        wrong.append('public/index.html: is a test build')
    weapons = len(re.findall(r"\{n:'", page[page.index('const GUNS=['):page.index('\nconst RAIL=')]))
    if weapons > 32 and '2**GUNS.length' in page:
        wrong.append('public/index.html: %d weapons do not fit into one number, see docs/weapons.md' % weapons)
    if shutil.which('node'):
        with tempfile.NamedTemporaryFile('w', suffix='.js', encoding='utf-8') as h:
            h.write(script)
            h.flush()
            p = run('node', '--check', h.name)
        if p.returncode:
            wrong.append('public/index.html: ' + ' '.join(p.stderr.strip().split('\n')[1:5])[:300])


def secrets(all_files):
    """The repository is public."""
    host, url = '', os.path.expanduser('~/.config/hyperquake/url')
    if os.path.isfile(url):
        with open(url) as h:
            host = re.sub(r'^\w+://|[/:].*$', '', h.read().strip())
    for f in all_files:
        if os.path.splitext(f)[1] not in TEXT or f.startswith(COPIED):
            continue
        text = read(f)
        if host and host in text:
            wrong.append('%s: holds the address of the server' % f)
        if re.search(r'-----BEGIN [A-Z ]*PRIVATE KEY', text):
            wrong.append('%s: holds a private key' % f)
        for mail in set(re.findall(r'[\w.+-]+@[\w-]+\.[a-z]{2,}\b', text)):
            if 'noreply' not in mail:
                wrong.append('%s: holds the e-mail address %s' % (f, mail))


def scripts(all_files):
    for f in all_files:
        if f.startswith(COPIED):
            continue
        if f.endswith('.py'):
            try:
                ast.parse(read(f), feature_version=(3, 8))
            except SyntaxError as e:
                wrong.append('%s: %s' % (f, e))
        elif f.endswith(('.js', '.mjs')) and shutil.which('node') and run('node', '--check', os.path.join(REPO, f)).returncode:
            wrong.append('%s: cannot be read as a script' % f)
    if importlib.util.find_spec('yaml'):
        p = run(sys.executable, os.path.join(REPO, '.claude/skills/okf-generate/scripts/validate.py'), 'docs', '--json')
        try:
            found = json.loads(p.stdout)
            for x in found.get('findings', found if isinstance(found, list) else []):
                if str(x.get('severity', x.get('level', ''))).lower() == 'error':
                    wrong.append('docs/%s: %s' % (x.get('path', x.get('file', '')), x.get('message', '')))
        except (ValueError, AttributeError):
            wrong.append('docs: the validator stopped: ' + (p.stderr or p.stdout)[-200:])


def main():
    how = sys.argv[1] if len(sys.argv) > 1 else ''
    if how == '--commit':
        try:
            command = json.load(sys.stdin).get('tool_input', {}).get('command', '')
        except (ValueError, AttributeError):
            return
        if not re.search(r'\bgit\b[^|;&\n]*\bcommit\b', command):
            return
    L, page = files(), read('public/index.html')
    docs = documents(L, page, page + ''.join(read(f) for f in L if f.endswith(('.py', '.js', '.mjs')) and not f.startswith(COPIED)))
    game(page)
    secrets(L)
    scripts(L)
    if wrong:
        print('%d things are wrong:\n%s' % (len(wrong), '\n'.join('  ' + w for w in wrong)), file=sys.stderr if how == '--commit' else sys.stdout)
        sys.exit({'--commit': 2, '--start': 0}.get(how, 1))
    if not how:
        print('All good: %d documents, %d files.' % (len(docs), len(L)))


if __name__ == '__main__':
    main()
