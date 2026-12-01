// Build the public site, then run this script with EDGE_PATH or CHROME_PATH set if needed.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import sharp from 'sharp';
import { sections } from '../editor/visual-guide/sections.mjs';

const dist = resolve('dist');
const output = resolve('editor/public/visual-guide');
const browserPath = process.env.CHROME_PATH || process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
if (!existsSync(join(dist, 'index.html'))) throw new Error('Run npm run build at the site root before capturing the guide.');
mkdirSync(output, { recursive: true });

const server = createServer((request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const file = resolve(dist, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''));
  if (!file.startsWith(dist + sep) || !existsSync(file)) {
    response.writeHead(404).end();
    return;
  }
  const extension = extname(file);
  const type = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' }[extension];
  if (type) response.setHeader('Content-Type', type);
  const bytes = readFileSync(file);
  response.end(extension === '.html'
    ? bytes.toString().replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    : bytes);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = 'http://127.0.0.1:' + server.address().port;
const profile = mkdtempSync(join(tmpdir(), 'ep-guide-browser-'));
const browser = spawn(browserPath, ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'], {
  windowsHide: true,
  stdio: 'ignore',
});
let browserError;
browser.on('error', (error) => { browserError = error; });
let socket;

async function waitFor(test) {
  for (let tries = 0; tries < 100; tries++) {
    if (browserError) throw browserError;
    const value = await test();
    if (value) return value;
    await sleep(100);
  }
  throw new Error('Timed out waiting for the capture browser.');
}

function preparePage(mode, origin) {
  const meta = (property) => document.querySelector('meta[property="' + property + '"]')?.content || '';
  document.documentElement.style.scrollBehavior = 'auto';
  document.querySelectorAll('img[loading=lazy]').forEach((img) => { img.loading = 'eager'; });
  const style = document.createElement('style');
  style.textContent = '*,*::before,*::after{animation:none!important;transition:none!important} .site-head{position:relative!important;inset:auto!important} body{padding-top:0!important} .hero-fallback,.door-art{transform:none!important} .menu{position:relative!important;inset:auto!important;width:100%!important;max-height:none!important;transform:none!important;opacity:1!important;visibility:visible!important}';
  document.head.append(style);
  document.querySelectorAll('.visit-form').forEach((form) => { form.hidden = false; });
  document.querySelectorAll('.faq-list details:first-child').forEach((item) => { item.open = true; });
  if (mode === 'menu') document.getElementById('menu').hidden = false;
  if (mode === 'form') {
    document.querySelectorAll('.pick-more').forEach((d) => { d.open = true; });
  }
  if (mode === 'learner') {
    const panel = document.getElementById('learner-panel');
    const chip = document.querySelector('.chip[data-learner="builder"]');
    if (panel && chip) {
      panel.hidden = false;
      panel.querySelector('.learner-img use')?.setAttribute('href', chip.querySelector('use')?.getAttribute('href') || '');
      panel.querySelector('.learner-kicker').textContent = chip.querySelector('span')?.textContent || '';
      panel.querySelector('.learner-text').textContent = chip.dataset.profile || '';
    }
  }
  if (mode === 'day') {
    const section = document.querySelector('.day');
    if (section) {
      section.classList.add('is-pinned');
      section.style.backgroundColor = '#FDF6E7';
      const pin = section.querySelector('.day-pin');
      if (pin) Object.assign(pin.style, { height: 'auto', minHeight: '0', paddingTop: '28px', paddingBottom: '28px' });
      const steps = [...section.querySelectorAll('.day-steps > li')];
      const timesBox = section.querySelector('.day-times');
      const photosBox = section.querySelector('.day-photos');
      const nav = section.querySelector('.day-nav');
      const focusIdx = Math.min(3, steps.length - 1); // 11:00 mid-morning showcase
      if (timesBox && photosBox && steps.length) {
        const span = document.createElement('span');
        span.textContent = steps[focusIdx].querySelector('time')?.textContent || '';
        timesBox.replaceChildren(span);
        const img = steps[focusIdx].querySelector('img');
        if (img) {
          img.loading = 'eager';
          img.style.opacity = '1';
          photosBox.replaceChildren(img);
        }
        steps.forEach((li, i) => { li.style.opacity = i === focusIdx ? '1' : '0'; li.style.visibility = i === focusIdx ? 'visible' : 'hidden'; });
        if (nav) {
          nav.replaceChildren(...steps.map((li, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'day-pill';
            btn.textContent = li.querySelector('time')?.textContent || '';
            if (i === focusIdx) btn.setAttribute('aria-current', 'step');
            return btn;
          }));
          nav.hidden = false;
        }
      }
      const arc = section.querySelector('.sun-arc');
      const prog = section.querySelector('.sun-arc-progress');
      const sun = section.querySelector('.sun');
      if (arc && sun) {
        const len = arc.getTotalLength();
        const frac = steps.length > 1 ? focusIdx / (steps.length - 1) : 0.375;
        const pt = arc.getPointAtLength(len * frac);
        sun.setAttribute('transform', `translate(${pt.x.toFixed(2)} ${pt.y.toFixed(2)})`);
        if (prog) {
          prog.style.strokeDasharray = `${len}`;
          prog.style.strokeDashoffset = `${(len * (1 - frac)).toFixed(2)}`;
        }
      }
    }
  }
  if (mode === 'navigation') {
    const header = document.querySelector('.site-head');
    const subnav = document.querySelector('.subnav');
    if (subnav) { subnav.style.position = 'relative'; header.append(subnav); }
  }
  if (mode === 'loader') {
    const loader = document.querySelector('.loader');
    Object.assign(loader.style, { display: 'grid', position: 'relative', minHeight: '380px', visibility: 'visible', clipPath: 'none' });
    loader.querySelectorAll('.loader-word,.loader-line,.lm-full,.lm-sun,.lm-rays').forEach((item) => { item.style.opacity = '1'; });
  }
  if (mode === 'morning' || mode === 'afternoon') {
    const morning = mode === 'morning';
    const desired = document.querySelector(morning ? '.compare-b' : '.compare-a');
    const other = document.querySelector(morning ? '.compare-a' : '.compare-b');
    desired.style.clipPath = 'none';
    other.style.visibility = 'hidden';
    document.querySelector(morning ? '.cap-a' : '.cap-b').style.visibility = 'hidden';
  }
  if (mode === 'subject') {
    const card = document.querySelector('.packet:has(.packet-back-photo)');
    const back = card.querySelector('.packet-back-photo');
    card.style.width = '340px';
    back.style.transform = 'none';
    back.style.visibility = 'visible';
    back.style.opacity = '1';
    back.style.zIndex = '2';
  }
  if (mode === 'story') {
    const card = document.querySelector('.card:has(.card-back)');
    const back = card.querySelector('.card-back');
    card.querySelector('.card-front').style.visibility = 'hidden';
    Object.assign(back.style, { transform: 'none', visibility: 'visible', opacity: '1', zIndex: 2 });
  }
  if (mode === 'seo') {
    const panel = document.createElement('section');
    panel.id = 'guide-seo';
    panel.style.cssText = 'width:min(640px,95vw);margin:32px auto;background:#fff;color:#222;border:1px solid #dadce0;border-radius:16px;overflow:hidden;font:16px/1.4 system-ui;box-shadow:0 4px 14px #2222';
    const tab = document.createElement('div');
    tab.className = 'seo-tab';
    tab.style.cssText = 'background:#f2f4f7;padding:14px 20px;display:flex;align-items:center;gap:10px;font-size:14px';
    const icon = document.createElement('img');
    icon.src = document.querySelector('link[rel=icon]')?.href || origin + '/favicon.svg';
    icon.style.width = '18px';
    tab.append(icon, document.title);
    panel.append(tab);
    const touchIcon = document.querySelector('link[rel=apple-touch-icon]');
    if (touchIcon && document.documentElement.dataset.page === 'home') {
      const shortcut = document.createElement('div');
      shortcut.className = 'seo-touch';
      shortcut.style.cssText = 'display:flex;align-items:center;gap:10px;padding:10px 20px;font-size:13px;color:#424843';
      const image = document.createElement('img');
      image.src = touchIcon.href;
      image.style.cssText = 'width:42px;border-radius:10px';
      shortcut.append(image, 'Home screen shortcut');
      panel.append(shortcut);
    }
    const box = document.createElement('div');
    box.style.padding = '18px 22px';
    for (const [className, value, styles] of [
      ['seo-site', 'entrepreneurs-at-play.vercel.app', 'color:#5b625e;font-size:13px'],
      ['seo-title', document.title, 'color:#243c9b;font-size:20px;margin-top:4px'],
      ['seo-description', document.querySelector('meta[name=description]')?.content || '', 'color:#424843;margin-top:6px'],
      ['seo-share', meta('og:title'), 'font-weight:600;margin-top:14px'],
    ]) {
      const line = document.createElement('div');
      line.className = className;
      line.textContent = value;
      line.style.cssText = styles;
      box.append(line);
    }
    const image = document.createElement('img');
    image.className = 'seo-image';
    image.src = meta('og:image') ? origin + new URL(meta('og:image')).pathname : origin + '/og-image.png';
    image.style.cssText = 'width:100%;max-height:270px;object-fit:contain;background:#f8f8f8;margin-top:10px';
    box.append(image);
    panel.append(box);
    document.body.replaceChildren(panel);
  }
}

function measure(section) {
  const root = document.querySelector(section.selector);
  if (!root) return null;
  const rect = (element) => {
    const box = element.getBoundingClientRect();
    return { x: box.left + scrollX, y: box.top + scrollY, w: box.width, h: box.height };
  };
  const bounds = rect(root);
  if (!bounds.w || !bounds.h) return null;
  const locations = {};
  for (const [path, fields] of Object.entries(section.fields)) {
    locations[path] = {};
    for (const [key, selector] of Object.entries(fields)) {
      const match = root.matches(selector) ? root : root.querySelector(selector);
      const box = match && getComputedStyle(match).visibility !== 'hidden' ? rect(match) : null;
      if (box?.w && box.h) locations[path][key] = box;
    }
  }
  return { bounds, locations, width: document.documentElement.clientWidth, height: document.documentElement.scrollHeight };
}

try {
  const port = await waitFor(() => {
    const file = join(profile, 'DevToolsActivePort');
    return existsSync(file) && readFileSync(file, 'utf8').split(/\r?\n/)[0];
  });
  const inspector = 'http://127.0.0.1:' + port;
  const tab = await waitFor(async () => (await (await fetch(inspector + '/json/list')).json()).find((target) => target.type === 'page'));
  socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((ok, fail) => { socket.onopen = ok; socket.onerror = fail; });
  let id = 0;
  const pending = new Map();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (!pending.has(message.id)) return;
    const { ok, fail } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) fail(new Error(message.error.message));
    else ok(message.result);
  };
  const call = (method, params = {}) => new Promise((ok, fail) => {
    pending.set(++id, { ok, fail });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression, awaitPromise = false) => {
    const result = await call('Runtime.evaluate', { expression, awaitPromise, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  };

  await call('Page.enable');
  const manifest = {};
  const captures = new Map();
  const ordered = [...sections].sort((a, b) => (a.page + a.prepare + a.mobile).localeCompare(b.page + b.prepare + b.mobile));
  let activeView;
  for (const section of ordered) {
    const view = JSON.stringify([section.page, section.prepare, section.mobile === true]);
    if (view !== activeView) {
      activeView = view;
      await call('Emulation.setDeviceMetricsOverride', { width: section.mobile ? 460 : 1080, height: 880, deviceScaleFactor: 1, mobile: false });
      const url = base + section.page + '?guide=' + encodeURIComponent(view);
      console.log('Capturing ' + section.page, section.prepare || '');
      const navigation = await call('Page.navigate', { url });
      if (navigation.errorText) {
        const response = await fetch(url);
        throw new Error(url + ' ' + navigation.errorText + ' (HTTP ' + response.status + ', ' + response.headers.get('content-type') + ')');
      }
      await waitFor(() => evaluate('location.href === ' + JSON.stringify(url) + ' && !!document.body && document.readyState !== "loading"').catch(() => false));
      await evaluate('(' + preparePage + ')(' + JSON.stringify(section.prepare || '') + ',' + JSON.stringify(base) + ')');
      await evaluate('Promise.race([Promise.all([document.fonts.ready, ...Array.from(document.images, image => image.decode().catch(() => {}))]), new Promise(resolve => setTimeout(resolve, 3000))])', true);
    }
    const geometry = await evaluate('(' + measure + ')(' + JSON.stringify(section) + ')');
    if (!geometry) { console.warn('Missing crop:', section.id, section.selector); continue; }
    const { bounds, width, height, locations } = geometry;
    const maxHeight = 610;
    const x = Math.max(0, Math.floor(bounds.x - 24));
    const right = Math.min(width, Math.ceil(bounds.x + bounds.w + 24));
    const top = Math.max(0, Math.floor(bounds.y - 24));
    const bottom = Math.min(height, Math.ceil(bounds.y + bounds.h + 24));
    async function shot(target) {
      const center = target ? target.y + target.h / 2 : top + 150;
      const block = Math.max(0, Math.floor((center - top) / 450));
      const y = Math.min(top + block * 450, Math.max(top, bottom - maxHeight));
      const clip = { x, y, width: right - x, height: Math.min(maxHeight, bottom - y), scale: 1 };
      const cacheKey = view + JSON.stringify(clip);
      if (!captures.has(cacheKey)) {
        const { data } = await call('Page.captureScreenshot', { format: 'png', clip, captureBeyondViewport: true });
        const file = await sharp(Buffer.from(data, 'base64')).resize({ width: 850, withoutEnlargement: true }).webp({ quality: 81 }).toBuffer();
        const name = section.id + '-' + createHash('sha256').update(file).digest('hex').slice(0, 9) + '.webp';
        writeFileSync(join(output, name), file);
        captures.set(cacheKey, name);
      }
      const shape = target || { x: x + clip.width / 3, y: y + clip.height / 3, w: clip.width / 3, h: Math.min(80, clip.height / 3) };
      const left = Math.max(x + 3, shape.x);
      const topEdge = Math.max(y + 3, shape.y);
      const rightEdge = Math.min(x + clip.width - 3, shape.x + shape.w);
      const bottomEdge = Math.min(y + clip.height - 3, shape.y + shape.h);
      return {
        image: captures.get(cacheKey),
        box: [(left - x) / clip.width, (topEdge - y) / clip.height, (rightEdge - left) / clip.width, (bottomEdge - topEdge) / clip.height].map(v => Number(Math.min(1, Math.max(0, v)).toFixed(4))),
        precise: !!target,
      };
    }
    for (const [path, fields] of Object.entries(section.fields)) {
      const previews = {};
      for (const [key, rect] of Object.entries(locations[path])) previews[key] = await shot(rect);
      const key = path.split('.').at(-1);
      manifest[path] = {
        page: section.page,
        anchor: section.selector.startsWith('#') && !section.selector.includes(' ') && section.prepare !== 'seo' ? section.selector : '',
        fallback: previews[key] || Object.values(previews)[0] || await shot(null),
        fields: previews,
      };
      if (Object.keys(fields).length && !Object.keys(previews).length) console.warn('No visible targets:', path);
    }
  }
  const entries = Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b));
  const lines = entries.map(([path, preview]) => '  ' + JSON.stringify(path) + ': ' + JSON.stringify(preview));
  writeFileSync(resolve('editor/visual-guide/previews.json'), '{\n' + lines.join(',\n') + '\n}\n');
  const retained = new Set(entries.flatMap(([, entry]) => [entry.fallback, ...Object.values(entry.fields)].map(({ image }) => image)));
  for (const file of readdirSync(output)) {
    if (/^[a-z0-9-]+-[a-f0-9]{9}\.webp$/.test(file) && !retained.has(file)) unlinkSync(join(output, file));
  }
  console.log('Captured ' + retained.size + ' crops for ' + entries.length + ' field locations.');
} finally {
  socket?.close();
  browser.kill();
  server.closeAllConnections();
  server.close();
}

