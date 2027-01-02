// Runs a script in the real game, in a Chrome without a window and on a server that exists only for that run.
//   node tests/browser.mjs script.mjs     script.mjs: export default async ({hq, ev, shot, sleep}) => { ... }
// hq(code) runs code inside the game, where all its functions and variables can be reached. ev(code) runs it in the page outside the game.
// shot(file) saves a picture. Nothing here reaches Firebase, the public game or the server on the internet.
// Needs Node 22, Python 3.8 and Chrome or Chromium (or the variable CHROME with the path of one).
import { spawn, execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO = resolve(fileURLToPath(import.meta.url), '../..');
export const sleep = ms => new Promise(r => setTimeout(r, ms));
const freePort = () => new Promise(r => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
const ended = p => new Promise(r => p.exitCode !== null || p.signalCode ? r() : p.once('exit', r));

// Whatever this process has started goes with it, also when a script breaks off: a browser that stays behind draws on and slows down every test after it
const started = new Set(); process.on('exit', () => { for (const p of started) p.kill(); });
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(1));

/** The game with a way in for tests, on a server of its own. */
export async function serve() {
  const dir = mkdtempSync(join(tmpdir(), 'hyperquake-')), state = join(dir, 'state'), port = await freePort();
  mkdirSync(state);
  for (const f of ['server.py', 'net.js']) cpSync(join(REPO, 'server', f), join(dir, f));
  cpSync(join(REPO, 'public/sound'), join(dir, 'sound'), { recursive: true });
  const page = readFileSync(join(REPO, 'public/index.html'), 'utf8').replace(/<script src="(https:\/\/www\.gstatic\.com\/firebasejs\/[^"]*|firebase-config\.js)"><\/script>\n/g, '');
  const end = page.lastIndexOf('}\n</script>');
  if (end < 0 || page.includes('firebasejs')) throw new Error('the page is not built the way this test expects');
  writeFileSync(join(dir, 'index.html'), page.slice(0, end) + 'globalThis.hq=c=>eval(c);\n' + page.slice(end));
  const p = spawn('python3', ['-I', join(dir, 'server.py'), port, '127.0.0.1'], { env: { ...process.env, STATE_DIRECTORY: state }, stdio: 'ignore' }); started.add(p);
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 50 && !(await fetch(url).catch(() => 0)); i++) await sleep(100);
  return { url, state, stop: async () => { p.kill(); await ended(p); rmSync(dir, { recursive: true, force: true }); } };
}

function chrome() {
  for (const c of [process.env.CHROME, 'google-chrome', 'chromium', 'chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean))
    try { execFileSync(c, ['--version'], { stdio: 'ignore' }); return c; } catch { /* the next one */ }
  throw new Error('no Chrome found, set CHROME to its path');
}

/** A page in a browser of its own. errors: what went wrong in it. gpu: draw with the graphics chip instead of the processor, to measure speed. */
export async function open(url, { width = 1280, height = 720, gpu = false } = {}) {
  const drawn = gpu ? [...(process.platform === 'linux' ? ['--use-angle=gl-egl'] : []), '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const dir = mkdtempSync(join(tmpdir(), 'hyperquake-chrome-'));
  const p = spawn(chrome(), ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', '--no-default-browser-check', ...drawn, '--mute-audio', `--window-size=${width},${height}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let bye = () => p.kill(); started.add(p);
  const close = async () => {
    bye(); await ended(p);
    for (let i = 0; i < 20; i++) try { return rmSync(dir, { recursive: true, force: true }); } catch { await sleep(150); } // its helpers write a little longer
  };
  try {
    const port = await new Promise((r, j) => { let b = ''; p.stderr.on('data', d => { b += d; const m = /ws:\/\/[^/]+:(\d+)\//.exec(b); if (m) r(m[1]); }); setTimeout(() => j(new Error('Chrome did not start')), 20000).unref(); });
    const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'), ws = new WebSocket(tab.webSocketDebuggerUrl), waiting = new Map(), errors = [];
    await new Promise(r => { ws.onopen = r; });
    let n = 0;
    ws.onmessage = ({ data }) => {
      const m = JSON.parse(data), q = m.params;
      if (m.id) { waiting.get(m.id)?.(m); waiting.delete(m.id); }
      else if (m.method === 'Runtime.exceptionThrown') errors.push(q.exceptionDetails.exception?.description ?? q.exceptionDetails.text);
      else if (m.method === 'Runtime.consoleAPICalled' && q.type === 'error') errors.push(q.args.map(a => a.value ?? a.description).join(' '));
    };
    const cmd = (method, params = {}) => new Promise(r => { waiting.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
    bye = () => { cmd('Browser.close'); setTimeout(() => p.kill(), 3000).unref(); };
    const ev = async expression => {
      const { result: r } = await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r?.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'the code did not run');
      return r?.result?.value;
    };
    const hq = code => ev(`hq(${JSON.stringify(code)})`);
    const shot = async file => writeFileSync(file, Buffer.from((await cmd('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
    await cmd('Runtime.enable'); await cmd('Page.enable');
    await cmd('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await cmd('Page.navigate', { url });
    for (let i = 0; i < 100 && !(await ev('typeof hq==="function"&&document.readyState==="complete"').catch(() => false)); i++) await sleep(100);
    return { ev, hq, shot, cmd, sleep, errors, close };
  } catch (e) { await close(); throw e; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const script = process.argv[2];
  if (!script) { console.log('node tests/browser.mjs script.mjs'); process.exit(1); }
  const server = await serve();
  let bad = 0, page;
  try { page = await open(server.url + '#test'); await (await import(pathToFileURL(resolve(script)))).default(page); }
  catch (e) { bad = 1; console.log('the script stopped:', e.message); }
  finally { await page?.close(); await server.stop(); }
  console.log('errors in the page:', page?.errors.length ? [...new Set(page.errors)].slice(0, 8) : 'none');
  process.exit(bad || page?.errors.length ? 1 : 0);
}
