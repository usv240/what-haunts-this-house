// Visual check (spec 02 task 5.2). Opens the static build in headless Chrome or Edge at 390, 768 and
// 1440 px wide, with reduced motion set, on the first screen and after each sample. It fails when any
// piece of text, ghost button or room number overlaps another, or when the page scrolls sideways.
//   node scripts/visual-check.ts                      serve packages/web/out (npm run build:pages first)
//   node scripts/visual-check.ts --url <https url>    check a deployed copy instead
//   node scripts/visual-check.ts --shots <dir>        also save one full-page PNG per width and state
// The browser is WHTH_BROWSER, or the first Chrome, Chromium or Edge found. Samples call no network.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve, sep } from 'node:path';

export const WIDTHS = [390, 768, 1440] as const;
const BASE = '/what-haunts-this-house/';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function findBrowser(): string {
  const env = process.env.WHTH_BROWSER;
  if (env) return env;
  const candidates = [
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  const found = candidates.find((c) => existsSync(c));
  if (!found) throw new Error('No Chrome, Chromium or Edge found. Set WHTH_BROWSER to its path.');
  return found;
}

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.txt': 'text/plain',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

/** Serves the static export under the Pages base path, on 127.0.0.1 only. */
function serve(dir: string): Promise<{ server: Server; url: string }> {
  const root = resolve(dir);
  const server = createServer((req, res) => {
    const path = decodeURIComponent((req.url ?? '/').split('?')[0]!);
    if (!path.startsWith(BASE)) {
      res.writeHead(404).end();
      return;
    }
    let file = normalize(join(root, path.slice(BASE.length)));
    if (file !== root && !file.startsWith(root + sep)) {
      res.writeHead(403).end();
      return;
    }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
  });
  return new Promise((ok) => {
    server.listen(0, '127.0.0.1', () => {
      const a = server.address();
      const port = typeof a === 'object' && a ? a.port : 0;
      ok({ server, url: `http://127.0.0.1:${port}${BASE}` });
    });
  });
}

type Cdp = { send: (method: string, params?: Record<string, unknown>) => Promise<Record<string, unknown>>; close: () => void };

async function connect(wsUrl: string): Promise<Cdp> {
  const ws = new WebSocket(wsUrl);
  await new Promise<void>((ok, fail) => {
    ws.addEventListener('open', () => ok());
    ws.addEventListener('error', () => fail(new Error('Could not connect to the browser.')));
  });
  let next = 0;
  const waiting = new Map<number, { ok: (v: Record<string, unknown>) => void; fail: (e: Error) => void }>();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(String(ev.data)) as { id?: number; result?: Record<string, unknown>; error?: { message: string } };
    if (msg.id === undefined) return;
    const w = waiting.get(msg.id);
    waiting.delete(msg.id);
    if (msg.error) w?.fail(new Error(msg.error.message));
    else w?.ok(msg.result ?? {});
  });
  return {
    send: (method, params = {}) =>
      new Promise((ok, fail) => {
        const id = ++next;
        waiting.set(id, { ok, fail });
        ws.send(JSON.stringify({ id, method, params }));
      }),
    close: () => ws.close(),
  };
}

async function launch(browser: string, profile: string): Promise<{ cdp: Cdp; stop: () => void }> {
  const flags = ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--remote-debugging-port=0', `--user-data-dir=${profile}`];
  // GitHub's Ubuntu runners do not allow Chrome's user namespace sandbox. The page is our own local build.
  if (process.env.CI) flags.push('--no-sandbox');
  const child = spawn(browser, [...flags, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const ws = await new Promise<string>((ok, fail) => {
    let buf = '';
    const t = setTimeout(() => fail(new Error('The browser did not start in 20 seconds.')), 20_000);
    child.stderr.on('data', (d: Buffer) => {
      buf += d.toString();
      const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf);
      if (m) {
        clearTimeout(t);
        ok(m[1]!);
      }
    });
    child.on('exit', () => fail(new Error('The browser exited before it started.')));
  });
  const host = new URL(ws).host;
  const list = (await (await fetch(`http://${host}/json/list`)).json()) as { type: string; webSocketDebuggerUrl: string }[];
  const page = list.find((t) => t.type === 'page');
  if (!page) throw new Error('The browser opened no page.');
  const cdp = await connect(page.webSocketDebuggerUrl);
  return { cdp, stop: () => (cdp.close(), child.kill()) };
}

/** Runs in the page. Returns one line per overlap or sideways scroll, and what it counted. */
const CHECK = String.raw`(() => {
  const shown = (el) => {
    if (el.closest('dialog:not([open])') || el.closest('.sr-only')) return false;
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.display === 'none' || s.visibility === 'hidden') return false;
    }
    return true;
  };
  const boxes = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let id = 0;
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (!el || !n.textContent.trim() || el.closest('.marker') || !shown(el)) continue;
    const r = document.createRange();
    r.selectNodeContents(n);
    id++;
    for (const b of r.getClientRects()) if (b.width > 1 && b.height > 1) boxes.push({ kind: 'text', id, name: n.textContent.trim().slice(0, 40), b });
  }
  for (const g of document.querySelectorAll('button.ghost')) boxes.push({ kind: 'ghost', id: ++id, name: (g.getAttribute('aria-label') || '').split('.')[0], b: g.getBoundingClientRect() });
  for (const m of document.querySelectorAll('.marker')) boxes.push({ kind: 'room number', id: ++id, name: m.textContent + ' (' + m.getAttribute('data-room') + ')', b: m.querySelector('circle').getBoundingClientRect() });
  const problems = [];
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], c = boxes[j];
      if (a.id === c.id) continue;
      const w = Math.min(a.b.right, c.b.right) - Math.max(a.b.left, c.b.left);
      const h = Math.min(a.b.bottom, c.b.bottom) - Math.max(a.b.top, c.b.top);
      if (w > 1 && h > 1) problems.push(a.kind + ' "' + a.name + '" overlaps ' + c.kind + ' "' + c.name + '" by ' + Math.round(w) + ' x ' + Math.round(h) + ' px');
    }
  }
  const house = document.querySelector('.house');
  if (house) {
    const hb = house.getBoundingClientRect();
    for (const m of document.querySelectorAll('.marker circle')) {
      const b = m.getBoundingClientRect();
      if (b.left < hb.left - 1 || b.right > hb.right + 1 || b.top < hb.top - 1 || b.bottom > hb.bottom + 1) problems.push('a room number sits outside the drawing');
    }
  }
  const sideways = document.documentElement.scrollWidth - window.innerWidth;
  if (sideways > 1) problems.push('the page scrolls sideways by ' + sideways + ' px');
  const markers = [...document.querySelectorAll('.marker text')].map((t) => t.textContent);
  const cards = [...document.querySelectorAll('.room-card .room-num')].map((t) => t.textContent);
  if (house && markers.join(',') !== cards.join(',')) problems.push('room numbers ' + markers.join(',') + ' do not match cards ' + cards.join(','));
  return JSON.stringify({ problems, texts: id, ghosts: document.querySelectorAll('button.ghost').length, markers: markers.length });
})()`;

async function evaluate(cdp: Cdp, expression: string): Promise<unknown> {
  const r = (await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })) as { result?: { value?: unknown } };
  return r.result?.value;
}

const sleep = (ms: number): Promise<void> => new Promise((ok) => setTimeout(ok, ms));

async function until(cdp: Cdp, expression: string, ms: number): Promise<boolean> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if ((await evaluate(cdp, expression)) === true) return true;
    await sleep(200);
  }
  return false;
}

async function main(): Promise<number> {
  const shots = arg('--shots');
  if (shots) mkdirSync(shots, { recursive: true });
  let server: Server | undefined;
  let url = arg('--url');
  if (!url) {
    const dir = arg('--dir') ?? 'packages/web/out';
    if (!existsSync(join(dir, 'index.html'))) throw new Error(`No static build in ${dir}. Run npm run build:pages first.`);
    ({ server, url } = await serve(dir));
  }
  const profile = mkdtempSync(join(tmpdir(), 'whth-visual-'));
  const { cdp, stop } = await launch(findBrowser(), profile);
  let failed = 0;
  try {
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    for (const width of WIDTHS) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
      let samples: string[] = [];
      for (let s = -1; ; s++) {
        // A fresh load for each state, so one sample's results never mix with the next.
        await cdp.send('Page.navigate', { url });
        if (!(await until(cdp, `document.readyState === 'complete' && document.querySelectorAll('.samples button').length > 0`, 20_000))) throw new Error('The page did not load.');
        if (s < 0) samples = (await evaluate(cdp, `[...document.querySelectorAll('.samples button')].map((b) => b.textContent)`)) as string[];
        if (s >= samples.length) break;
        const state = s < 0 ? 'first screen' : String(samples[s]);
        if (s >= 0) {
          // A click before React hydrates does nothing, so click until the room cards show.
          const open = `(() => { if (document.querySelector('.room-card')) return true; document.querySelectorAll('.samples button')[${s}].click(); return false; })()`;
          if (!(await until(cdp, open, 20_000))) throw new Error(`${state} did not open.`);
          await sleep(400);
        }
        const r = JSON.parse(String(await evaluate(cdp, CHECK))) as { problems: string[]; texts: number; ghosts: number; markers: number };
        const head = `${width} px, ${state}: ${r.texts} text pieces, ${r.ghosts} ghosts, ${r.markers} room numbers`;
        if (r.problems.length === 0) console.log(`ok   ${head}`);
        else {
          failed++;
          console.log(`FAIL ${head}`);
          for (const p of r.problems.slice(0, 20)) console.log(`     ${p}`);
          if (r.problems.length > 20) console.log(`     and ${r.problems.length - 20} more`);
        }
        if (shots) {
          const m = (await cdp.send('Page.getLayoutMetrics')) as { cssContentSize: { height: number } };
          const shot = (await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: Math.ceil(m.cssContentSize.height), scale: 1 } })) as { data: string };
          writeFileSync(join(shots, `${width}-${s < 0 ? 'first' : `sample-${s + 1}`}.png`), Buffer.from(shot.data, 'base64'));
        }
      }
    }
  } finally {
    stop();
    server?.close();
    await sleep(500);
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  console.log(failed === 0 ? 'visual check ok' : `visual check failed in ${failed} views`);
  return failed === 0 ? 0 : 1;
}

process.exitCode = await main().catch((e: Error) => {
  console.error(e.message);
  return 2;
});
