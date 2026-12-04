// Visual check (spec 02 task 5.2). Opens the static build in headless Chrome or Edge at 390, 768 and
// 1440 px wide, in the day and night themes, with reduced motion set, on the first screen, after each sample and with a
// source panel open. It fails when any piece of text, ghost button or room number overlaps another, when the page
// scrolls sideways, when axe-core (colour contrast on) finds a violation, when a ghost is hidden, outside the drawing or
// under 3:1 against it, or when anything animates with reduced motion set (02:7.5, 02:7.7). Each sample plays the staged
// reveal: at least 3 distinct house states and 7 status rows while the records arrive, and with reduced motion no
// animation at any point (06:5.3, 06:5.4). A failed source row has no browser hook: the page tests cover it (06:8.2).
//   node scripts/visual-check.ts                      serve packages/web/out (npm run build:pages first)
//   node scripts/visual-check.ts --url <https url>    check a deployed copy instead
//   node scripts/visual-check.ts --shots <dir>        also save one full-page PNG per width and state
//   --readme <dir>                                    also save the README screenshots there (06:10, reduced motion)
//   --og <file>                                       also save the 1200 by 630 Open Graph image, the night house with Perdido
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
    // A closed details section shows only its summary (06:4.3).
    if (el.closest('details:not([open])') && !el.closest('summary')) return false;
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

/**
 * Runs in the page (02:7.7). Every ghost sits inside the drawing at full opacity, and its body or its
 * outline is at least 3:1 against the drawing behind its centre (WCAG 2.2 1.4.11). With reduced motion
 * set, nothing is animating.
 */
const GHOSTS = String.raw`(() => {
  const rgb = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s || ''); return m ? m[1].split(/[\s,\/]+/).filter(Boolean).slice(0, 3).map(Number) : null; };
  const lum = (c) => { const v = c.map((x) => x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const problems = [];
  const house = document.querySelector('.house');
  const ghosts = [...document.querySelectorAll('button.ghost')];
  let lowest = Infinity;
  if (house) {
    for (const g of ghosts) {
      const name = (g.getAttribute('aria-label') || '').split('.')[0];
      // elementsFromPoint sees only the viewport, so bring the ghost into view first.
      g.scrollIntoView({ block: 'center', inline: 'center' });
      const b = g.getBoundingClientRect();
      const hb = house.getBoundingClientRect();
      if (b.width < 44 || b.height < 44) problems.push('ghost "' + name + '" is smaller than 44 px');
      if (b.left < hb.left - 4 || b.right > hb.right + 4 || b.top < hb.top - 4 || b.bottom > hb.bottom + 4) problems.push('ghost "' + name + '" sits outside the drawing');
      for (let e = g.querySelector('.ghost-svg'); e && e !== document.body; e = e.parentElement) {
        const s = getComputedStyle(e);
        if (s.visibility !== 'visible' || s.display === 'none' || Number(s.opacity) < 1) { problems.push('ghost "' + name + '" is not fully shown'); break; }
      }
      const cx = (b.left + b.right) / 2, cy = (b.top + b.bottom) / 2;
      const under = document.elementsFromPoint(cx, cy).find((e) => e.closest('.house-svg') && !e.closest('.marker') && e.tagName.toLowerCase() !== 'svg' && getComputedStyle(e).fill !== 'none');
      if (!under) { problems.push('nothing drawn behind ghost "' + name + '"'); continue; }
      const f = getComputedStyle(under).fill;
      const backs = f.startsWith('url') ? [...document.querySelectorAll('.house-svg stop')].map((s) => rgb(getComputedStyle(s).stopColor)) : [rgb(f)];
      const body = rgb(getComputedStyle(g.querySelector('.ghost-body')).fill);
      const line = rgb(getComputedStyle(g.querySelector('.ghost-body')).stroke);
      for (const back of backs) {
        if (!back || !body || !line) { problems.push('could not read the colours of ghost "' + name + '"'); continue; }
        const best = Math.max(ratio(body, back), ratio(line, back));
        lowest = Math.min(lowest, best);
        if (best < 3) problems.push('ghost "' + name + '" is ' + best.toFixed(2) + ':1 against the drawing');
      }
    }
  }
  window.scrollTo(0, 0);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const running = document.getAnimations().filter((a) => a.playState === 'running').length;
  if (reduce && running > 0) problems.push(running + ' animations run with reduced motion set');
  return JSON.stringify({ problems, ghosts: ghosts.length, lowest: Number.isFinite(lowest) ? lowest : null, running });
})()`;

/** Runs in the page (06:4.4). Each of the three is inside the viewport with the page scrolled to the top. */
const FIRST_SCREEN = String.raw`(() => {
  window.scrollTo(0, 0);
  const out = [];
  for (const [sel, name] of [['.big-number', 'the number'], ['.first-house svg', 'the house'], ['#address', 'the address field']]) {
    const el = document.querySelector(sel);
    if (!el) { out.push(name + ' is missing'); continue; }
    const b = el.getBoundingClientRect();
    if (b.top < 0 || b.bottom > innerHeight || b.left < 0 || b.right > innerWidth) out.push(name + ' is not fully in view: top ' + Math.round(b.top) + ', bottom ' + Math.round(b.bottom) + ' of ' + innerHeight + ' px');
  }
  return out;
})()`;

/**
 * Runs in the page before a sample opens (06:5.3, 06:5.4). Records each distinct drawing of the house while the
 * records arrive, the status rows seen, and the most animations running at once.
 */
const RECORD = String.raw`(() => {
  if (window.__reveal) return;
  const rec = { states: [], rows: 0, running: 0, done: false };
  window.__reveal = rec;
  const tick = () => {
    const r = document.querySelector('.results');
    rec.rows = Math.max(rec.rows, document.querySelectorAll('.status-rows > li').length);
    if (r && r.getAttribute('data-complete') === 'false') {
      const h = r.querySelector('.house');
      if (h && !rec.states.includes(h.innerHTML)) rec.states.push(h.innerHTML);
    }
    rec.running = Math.max(rec.running, document.getAnimations().filter((a) => a.playState === 'running').length);
    if (r && r.getAttribute('data-complete') === 'true') { rec.done = true; return; }
    setTimeout(tick, 20);
  };
  tick();
})()`;

/**
 * Runs in the page (06:6.1). The attic draws one tally mark per declaration the attic card counts, and at
 * 1440 px the upright marks of a group stand at least 6 px apart.
 */
const TALLY = String.raw`(() => {
  const marks = [...document.querySelectorAll('.results .house-svg .mark')];
  const chip = (document.querySelector('.chip-count') || {}).textContent || '';
  const m = /Disaster declarations: (?:at least )?([\d,]+)/.exec(chip);
  const n = m ? Number(m[1].replace(/,/g, '')) : 0;
  const out = [];
  if (marks.length !== n) out.push('the attic draws ' + marks.length + ' marks but its card counts ' + n);
  const ups = marks.filter((x) => !x.classList.contains('cross')).map((x) => x.getBoundingClientRect()).map((r) => ({ x: r.left + r.width / 2, y: Math.round(r.top) }));
  let min = Infinity;
  for (let i = 1; i < ups.length; i++) if (ups[i].y === ups[i - 1].y) min = Math.min(min, ups[i].x - ups[i - 1].x);
  if (innerWidth >= 1440 && min < 6) out.push('the tally marks stand ' + min.toFixed(1) + ' px apart, under 6 px');
  if (/quiet/i.test(chip)) out.push('the attic card calls the declarations quiet');
  return JSON.stringify({ out, n: marks.length, min: Number.isFinite(min) ? Math.round(min * 10) / 10 : null });
})()`;

/** Runs in the page (06:9.1, 06:9.2): opens the Pipe Test, walks its steps and picks "Easy to scratch". */
const PIPE = String.raw`(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const btn = (t) => [...document.querySelectorAll('button')].find((b) => b.textContent === t);
  const open = btn('Check the pipe yourself');
  if (!open) return JSON.stringify(['no "Check the pipe yourself" button']);
  open.click();
  await wait(100);
  for (let i = 0; i < 4; i++) { btn('Next step').click(); await wait(80); }
  const radio = document.querySelector('input[name="pipe-found"][value="lead"]');
  if (!radio) return JSON.stringify(['no choices on the last step']);
  radio.click();
  await wait(150);
  const out = [];
  if (!document.querySelector('.pipe-result')) out.push('no EPA result after a choice');
  if (!document.querySelector('#letter .own-check')) out.push('the water system request has no own-check line');
  for (const el of document.querySelectorAll('.pipe-test button, .pipe-test label')) {
    const r = el.getBoundingClientRect();
    if (r.height < 44) out.push('a Pipe Test target is ' + Math.round(r.height) + ' px high: ' + el.textContent.slice(0, 30));
  }
  document.querySelector('.pipe-guide').scrollIntoView({ block: 'start' });
  return JSON.stringify(out);
})()`;

const AXE_RUN = `axe.run(document, { resultTypes: ['violations'] }).then((r) => JSON.stringify(r.violations.map((v) => v.id + ' on ' + v.nodes.length + ': ' + v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(', '))))`;

/** Runs in the page: the house and its room cards, in page coordinates, for the README screenshots and the Open Graph image. */
const WRAP = String.raw`(() => {
  window.scrollTo(0, 0);
  const box = (el) => { const b = el.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, width: b.width, height: b.height }; };
  return JSON.stringify({ ...box(document.querySelector('.results .house-wrap')), house: box(document.querySelector('.results .house')) });
})()`;

/**
 * Runs in the page with motion allowed (06:10.1, 06:10.5). The buttons transition named properties only; the first
 * ghost opens its source panel, which runs panel-in.
 */
const PANEL_MOTION = String.raw`(async () => {
  const out = [];
  const t = getComputedStyle(document.querySelector('.btn')).transitionProperty;
  if (/\ball\b/.test(t) || !t.includes('transform')) out.push('a button transitions "' + t + '"');
  document.querySelector('button.ghost').click();
  let d = null;
  for (let i = 0; i < 60 && !d; i++) { await new Promise((r) => requestAnimationFrame(r)); d = document.querySelector('dialog[open]'); }
  if (!d) return JSON.stringify(out.concat('the source panel did not open'));
  const names = d.getAnimations().map((a) => a.animationName);
  if (!names.includes('panel-in')) out.push('the source panel opened with no panel-in animation (' + names.join(', ') + ')');
  return JSON.stringify(out);
})()`;

/** Runs in the page with the source panel open: every ghost loop is paused and none runs. */
const PAUSED = String.raw`(() => {
  const loops = [...document.querySelectorAll('.ghost-svg')].flatMap((e) => e.getAnimations());
  const running = loops.filter((a) => a.playState === 'running').length;
  const paused = loops.filter((a) => a.playState === 'paused').length;
  const out = [];
  if (running > 0) out.push(running + ' ghost loops still run with the source panel open');
  if (paused === 0) out.push('no ghost loop was paused');
  return JSON.stringify({ out, paused });
})()`;

type Theme = 'day' | 'night';
export const THEMES: readonly Theme[] = ['day', 'night'];

async function main(): Promise<number> {
  const shots = arg('--shots');
  if (shots) mkdirSync(shots, { recursive: true });
  const readme = arg('--readme');
  if (readme) mkdirSync(readme, { recursive: true });
  const ogFile = arg('--og');
  let server: Server | undefined;
  let url = arg('--url');
  if (!url) {
    const dir = arg('--dir') ?? 'packages/web/out';
    if (!existsSync(join(dir, 'index.html'))) throw new Error(`No static build in ${dir}. Run npm run build:pages first.`);
    ({ server, url } = await serve(dir));
  }
  const axeSource = readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
  const profile = mkdtempSync(join(tmpdir(), 'whth-visual-'));
  const { cdp, stop } = await launch(findBrowser(), profile);
  let failed = 0;
  const report = (head: string, problems: string[]): void => {
    if (problems.length === 0) {
      console.log(`ok   ${head}`);
      return;
    }
    failed++;
    console.log(`FAIL ${head}`);
    for (const p of problems.slice(0, 20)) console.log(`     ${p}`);
    if (problems.length > 20) console.log(`     and ${problems.length - 20} more`);
  };
  const motion = (value: 'reduce' | 'no-preference') => cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
  /** A fresh load, then the theme and the sample. Clicks before React hydrates do nothing, so each click repeats until it shows. */
  let reveal: { states: number; rows: number; running: number } | null = null;
  const open = async (theme: Theme, s: number, midShot?: string): Promise<string[]> => {
    reveal = null;
    // Each view starts as a first visit: no stored theme (06:4.6).
    await cdp.send('Storage.clearDataForOrigin', { origin: new URL(url!).origin, storageTypes: 'local_storage' });
    await cdp.send('Page.navigate', { url });
    if (!(await until(cdp, `document.readyState === 'complete' && document.querySelectorAll('.samples button').length > 0`, 20_000))) throw new Error('The page did not load.');
    if (theme === 'night') {
      const night = `(() => { if (document.documentElement.classList.contains('night')) return true; document.querySelector('.night-btn').click(); return false; })()`;
      if (!(await until(cdp, night, 20_000))) throw new Error('The Night button did not switch the theme.');
    }
    const samples = (await evaluate(cdp, `[...document.querySelectorAll('.samples button')].map((b) => b.textContent)`)) as string[];
    if (s >= 0 && s < samples.length) {
      // 06:5.3: the sample plays the staged reveal; the recorder starts before the click.
      const click = `(() => { ${RECORD}; if (document.querySelector('.status-list, .results')) return true; document.querySelectorAll('.samples button')[${s}].click(); return false; })()`;
      if (!(await until(cdp, click, 20_000))) throw new Error(`${samples[s]} did not open.`);
      if (midShot) {
        // One screenshot of the page while the records still arrive.
        if (await until(cdp, `(window.__reveal?.states.length ?? 0) >= 2 && !!document.querySelector('.results[data-complete="false"]')`, 5_000)) {
          await evaluate(cdp, `(document.querySelector('.status-list') ?? document.querySelector('.results')).scrollIntoView({ block: 'start' })`);
          const shot = (await cdp.send('Page.captureScreenshot', { format: 'png' })) as { data: string };
          writeFileSync(midShot, Buffer.from(shot.data, 'base64'));
        }
      }
      if (!(await until(cdp, `!!document.querySelector('.results[data-complete="true"]') && window.__reveal?.done === true`, 20_000))) throw new Error(`${samples[s]} did not finish.`);
      reveal = JSON.parse(String(await evaluate(cdp, `JSON.stringify({ states: window.__reveal.states.length, rows: window.__reveal.rows, running: window.__reveal.running })`))) as typeof reveal;
      await evaluate(cdp, 'window.scrollTo(0, 0)');
      // Each ghost's entrance is over by 240 ms plus 60 ms per ghost before it.
      await sleep(900);
    }
    return samples;
  };
  const axe = async (): Promise<string[]> => {
    if ((await evaluate(cdp, `typeof axe`)) !== 'object') await evaluate(cdp, axeSource);
    return JSON.parse(String(await evaluate(cdp, AXE_RUN))) as string[];
  };
  try {
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    // The static build's CSP allows scripts only from the site and census.gov; axe-core is added by the check.
    await cdp.send('Page.setBypassCSP', { enabled: true });
    await motion('reduce');
    for (const theme of THEMES) {
      for (const width of WIDTHS) {
        // 06:4.4: a phone is checked at 390 by 844, the others at 900 px high.
        const height = width === 390 ? 844 : 900;
        await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
        let samples: string[] = [];
        for (let s = -1; s < 0 || s < samples.length; s++) {
          const mid = shots && s === 0 && width !== 768 ? join(shots, `${theme}-${width}-sample-1-reading.png`) : undefined;
          const listed = await open(theme, s, mid);
          if (s >= 0) {
            // 06:5.3, 06:5.4: at least 3 distinct house states while the records arrive, and nothing moves with reduced motion.
            const rv = reveal as { states: number; rows: number; running: number } | null;
            const p: string[] = [];
            if (!rv) p.push('the staged reveal was not recorded');
            else {
              if (rv.states < 3) p.push(`only ${rv.states} house states were seen while the records arrived`);
              if (rv.rows < 7) p.push(`only ${rv.rows} status rows were shown while the records arrived`);
              if (rv.running > 0) p.push(`${rv.running} animations ran during the reveal with reduced motion set`);
            }
            report(`${theme}, ${width} px, ${samples[s] ?? s}, staged reveal: ${rv?.states ?? 0} house states while reading, ${rv?.rows ?? 0} status rows, at most ${rv?.running ?? 0} animations`, p);
          }
          if (s < 0) samples = listed;
          const state = s < 0 ? 'first screen' : String(samples[s]);
          if (theme === 'night' && (await evaluate(cdp, `document.documentElement.classList.contains('night')`)) !== true) throw new Error('The night theme was lost.');
          const r = JSON.parse(String(await evaluate(cdp, CHECK))) as { problems: string[]; texts: number; ghosts: number; markers: number };
          const g = JSON.parse(String(await evaluate(cdp, GHOSTS))) as { problems: string[]; ghosts: number; lowest: number | null; running: number };
          const a = await axe();
          if (s < 0 && (width === 390 || width === 1440)) {
            // 06:4.4: the number, the house and the address field show without scrolling.
            const fold = (await evaluate(cdp, FIRST_SCREEN)) as string[];
            report(`${theme}, ${width} by ${height} px, first screen without scrolling: the number, the house and the address field`, fold);
            if (theme === 'night') {
              // 06:4.6: remembered under one key, holding only "night", and still night after a reload.
              const stored = String(await evaluate(cdp, `JSON.stringify(Object.keys(localStorage).map((k) => k + '=' + localStorage.getItem(k)))`));
              await cdp.send('Page.reload');
              const kept = await until(
                cdp,
                `document.documentElement.classList.contains('night') && document.querySelector('.night-btn')?.textContent === 'Day' && document.querySelector('.night-btn')?.getAttribute('aria-pressed') === 'true'`,
                20_000,
              );
              report(`${theme}, ${width} px, theme remembered: ${stored}`, [...(stored === '["whth-theme=night"]' ? [] : [`stored ${stored}`]), ...(kept ? [] : ['the night theme was not kept after a reload'])]);
            }
          }
          const low = g.lowest === null ? '' : `, lowest ghost contrast ${g.lowest.toFixed(1)}:1`;
          report(`${theme}, ${width} px, ${state}: ${r.texts} text pieces, ${r.ghosts} ghosts, ${r.markers} room numbers${low}, axe ${a.length}`, [...r.problems, ...g.problems, ...a.map((x) => `axe: ${x}`)]);
          if (shots) {
            const m = (await cdp.send('Page.getLayoutMetrics')) as { cssContentSize: { height: number } };
            const shot = (await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: Math.ceil(m.cssContentSize.height), scale: 1 } })) as { data: string };
            writeFileSync(join(shots, `${theme}-${width}-${s < 0 ? 'first' : `sample-${s + 1}`}.png`), Buffer.from(shot.data, 'base64'));
          }
          if (readme && theme === 'day' && s < 0 && width !== 768) {
            // The first screen as a first visit sees it, light, without scrolling.
            const shot = (await cdp.send('Page.captureScreenshot', { format: 'png' })) as { data: string };
            writeFileSync(join(readme, `first-screen-${width}.png`), Buffer.from(shot.data, 'base64'));
          }
          if (readme && s === 0 && (width === 1440 || (width === 390 && theme === 'day'))) {
            // The house and its room cards, from the top of the drawing.
            const w = JSON.parse(String(await evaluate(cdp, WRAP))) as { x: number; y: number; width: number; height: number };
            const clip = width === 390 ? { x: 0, y: w.y - 8, width: 390, height: 1150, scale: 1 } : { x: w.x - 16, y: w.y - 8, width: w.width + 32, height: 1000, scale: 1 };
            const shot = (await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip })) as { data: string };
            writeFileSync(join(readme, `${theme === 'night' ? 'night-' : ''}perdido-${width}.png`), Buffer.from(shot.data, 'base64'));
          }
          if (s >= 0) {
            const tally = JSON.parse(String(await evaluate(cdp, TALLY))) as { out: string[]; n: number; min: number | null };
            report(`${theme}, ${width} px, ${state}, attic tally: ${tally.n} marks, upright marks ${tally.min ?? 'n/a'} px apart`, tally.out);
          }
          if (s >= 0 && g.ghosts > 0) {
            // The same state with the first ghost's source panel open.
            const panel = `(() => { if (document.querySelector('dialog[open]')) return true; document.querySelector('button.ghost').click(); return false; })()`;
            if (!(await until(cdp, panel, 10_000))) throw new Error(`${state}: the source panel did not open.`);
            await sleep(200);
            const p = (await evaluate(cdp, `(() => { const d = document.querySelector('dialog[open]').getBoundingClientRect(); const out = []; if (d.left < 0 || d.right > innerWidth + 1) out.push('the source panel is wider than the page'); const side = document.documentElement.scrollWidth - innerWidth; if (side > 1) out.push('the page scrolls sideways by ' + side + ' px'); return out; })()`)) as string[];
            const pa = await axe();
            report(`${theme}, ${width} px, ${state}, source panel open: axe ${pa.length}`, [...p, ...pa.map((x) => `axe: ${x}`)]);
            if (shots) {
              const shot = (await cdp.send('Page.captureScreenshot', { format: 'png' })) as { data: string };
              writeFileSync(join(shots, `${theme}-${width}-sample-${s + 1}-panel.png`), Buffer.from(shot.data, 'base64'));
            }
            await evaluate(cdp, `document.querySelector('dialog[open] .btn')?.click()`);
            await sleep(150);
          }
          if (s >= 0 && String(samples[s]).includes('New York')) {
            // 06:9: the Pipe Test open on the New York sample, with an answer picked.
            const pp = JSON.parse(String(await evaluate(cdp, PIPE))) as string[];
            await sleep(200);
            const pr = JSON.parse(String(await evaluate(cdp, CHECK))) as { problems: string[] };
            const pa = await axe();
            report(`${theme}, ${width} px, ${state}, Pipe Test open with an answer: axe ${pa.length}`, [...pp, ...pr.problems, ...pa.map((x) => `axe: ${x}`)]);
            if (shots) {
              const shot = (await cdp.send('Page.captureScreenshot', { format: 'png' })) as { data: string };
              writeFileSync(join(shots, `${theme}-${width}-sample-${s + 1}-pipe-test.png`), Buffer.from(shot.data, 'base64'));
            }
          }
        }
      }
    }
    if (ogFile) {
      // 06:10: the Open Graph image, 1200 by 630. A 1500 by 787.5 px region round the house, at a scale of 0.8.
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
      await open('night', 0);
      const w = JSON.parse(String(await evaluate(cdp, WRAP))) as { x: number; y: number; width: number; height: number; house: { x: number; y: number; width: number; height: number } };
      const clip = { x: Math.max(0, w.x + w.width / 2 - 750), y: Math.max(0, w.house.y - 4), width: 1500, height: 787.5, scale: 0.8 };
      const shot = (await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip })) as { data: string };
      const png = Buffer.from(shot.data, 'base64');
      writeFileSync(ogFile, png);
      const size = [png.readUInt32BE(16), png.readUInt32BE(20)];
      report(`night, Open Graph image ${size.join(' by ')} px`, size[0] === 1200 && size[1] === 630 ? [] : ['the Open Graph image is not 1200 by 630 px']);
    }
    // Reduced motion must be what stops the ghosts: with no preference, they move.
    await motion('no-preference');
    for (const theme of THEMES) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
      await open(theme, 0);
      const rv = reveal as { states: number; running: number } | null;
      report(`${theme}, 1440 px, first sample, motion allowed: the ghosts entered with ${rv?.running ?? 0} animations at most during the reveal`, rv && rv.running > 0 ? [] : ['no animation ran during the reveal with motion allowed']);
      const g = JSON.parse(String(await evaluate(cdp, GHOSTS))) as { ghosts: number; running: number };
      report(`${theme}, 1440 px, first sample, motion allowed: ${g.running} animations running`, g.ghosts > 0 && g.running === 0 ? ['no ghost moves with motion allowed'] : []);
      // 06:10.1: the buttons name their transitions; 06:10.5: the source panel fades and scales in, and the
      // ghosts' loops pause while it is open.
      const pn = JSON.parse(String(await evaluate(cdp, PANEL_MOTION))) as string[];
      await sleep(300);
      const paused = JSON.parse(String(await evaluate(cdp, PAUSED))) as { out: string[]; paused: number };
      await evaluate(cdp, `document.querySelector('dialog[open] .btn')?.click()`);
      await sleep(150);
      report(`${theme}, 1440 px, source panel with motion allowed: it enters with panel-in, ${paused.paused} ghost loops paused`, [...pn, ...paused.out]);
    }
  } finally {
    stop();
    server?.close();
    await sleep(500);
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {
      // On Windows the browser can hold its profile for a moment after it exits. The check's result stands.
      console.log(`note: the browser profile ${profile} could not be removed yet`);
    }
  }
  console.log(failed === 0 ? 'visual check ok' : `visual check failed in ${failed} views`);
  return failed === 0 ? 0 : 1;
}
process.exitCode = await main().catch((e: Error) => {
  console.error(e.message);
  return 2;
});
