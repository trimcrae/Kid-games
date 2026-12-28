// Run from the project root with CHROMIUM_PATH or STUDIO_WEBKIT=1.
// STUDIO_URL accepts the full published page URL for a second, live check.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createServer } = require('node:http');
const { chromium, webkit } = require('playwright-core');
const root = path.resolve(__dirname, '..');
const types = {
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.css': 'text/css',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
};
const server = createServer((req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const name = decodeURIComponent(url.pathname);
    const file = path.resolve(root, '.' + name + (name.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root + path.sep) || !fs.statSync(file).isFile()) throw Error();
    const len = fs.statSync(file).size;
    let start = 0,
      end = len - 1;
    const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    if (range) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(end, Number(range[2]));
      if (start > end) {
        res.writeHead(416).end();
        return;
      }
      res.statusCode = 206;
      res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + len);
    }
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Length', end - start + 1);
    res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file, { start, end }).pipe(res);
  } catch {
    res.writeHead(404).end();
  }
});
async function check() {
  const engine = process.env.STUDIO_WEBKIT ? 'WebKit' : 'Chromium';
  let browser;
  try {
    let url = process.env.STUDIO_URL;
    if (!url) {
      await new Promise((r) => server.listen(0, '127.0.0.1', r));
      url = 'http://127.0.0.1:' + server.address().port + '/creature-studio/';
    }
    browser =
      engine === 'WebKit'
        ? await webkit.launch()
        : await chromium.launch({
            executablePath: process.env.CHROMIUM_PATH,
            args: ['--enable-unsafe-swiftshader'],
          });
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (res) => {
      if (res.status() >= 400) errors.push(res.status() + ' ' + res.url());
    });
    page.on('download', (d) => errors.push('Unexpected file download ' + d.suggestedFilename()));
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.log('Browser:', msg.text().slice(0, 150));
    });
    async function shot(label) {
      if (process.env.STUDIO_SHOTS)
        await page.screenshot({ path: path.join(process.env.STUDIO_SHOTS, label + '.jpg') });
    }
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(
      () => document.querySelector('#names').options.length || document.querySelector('#viewer').hidden,
    );
    await shot('studio');
    assert.equal(
      await page.locator('#names option').count(),
      16,
      '3D house roster did not load. ' + errors.join(' '),
    );
    await page.tap('#dress');
    await page.tap('#step');
    await page.tap('#wild');
    assert.equal(await page.locator('#names option').count(), 43);
    await page.tap('#next');
    assert.equal(await page.locator('#names').inputValue(), 'elephant');
    await page.tap('#prev');
    await page.tap('#special');
    await page.tap('#step');
    assert.equal(await page.locator('#play').textContent(), 'Play');
    console.log('PASS', engine, 'both 3D rosters, touch controls and frame step');
    for (const width of [320, 390, 430, 820, 1280, 390]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
        'Overflow at ' + width,
      );
    }
    await shot('wildlife');
    await page.tap('a[href="#videos"]');
    await shot('movies');
    for (const [selector, duration] of [
      ['#safari video', 12],
      ['#herd video', 6],
      ['#nest video', 18],
      ['#playback video', 9],
      ['#walkthrough video', 8],
      ['#listen audio', 22],
    ]) {
      const el = page.locator(selector);
      await el.scrollIntoViewIfNeeded();
      // Preserve a real touch gesture even when the browser draws its own controls.
      await el.evaluate((m) => {
        const trigger = document.createElement('button');
        trigger.id = 'test-start';
        trigger.textContent = 'Start';
        trigger.onclick = () => {
          m.play().catch((e) => (m.dataset.failure = e.message));
          trigger.remove();
        };
        m.before(trigger);
      });
      await page.tap('#test-start');
      await page.waitForFunction((sel) => {
        const m = document.querySelector(sel);
        return m.currentTime > 0.04 || m.error || m.dataset.failure;
      }, selector);
      const stats = await el.evaluate((m) => [
        m.duration,
        m.error?.message,
        m.dataset.failure,
        m.tagName === 'AUDIO' || m.playsInline,
      ]);
      assert(
        Math.abs(stats[0] - duration) < 0.4 && !stats[1] && !stats[2] && stats[3],
        selector + ' ' + JSON.stringify(stats),
      );
      await el.evaluate((m) => (m.currentTime = m.duration * 0.6));
      await page.waitForFunction((sel) => {
        const m = document.querySelector(sel);
        return m.currentTime > m.duration * 0.6 && !m.seeking && m.readyState >= 2;
      }, selector);
      await el.evaluate((m) => m.pause());
      console.log('PASS', engine, selector, 'play and seek');
    }
    await page.locator('#compare').scrollIntoViewIfNeeded();
    await page.evaluate(() => Promise.all([...document.images].map((img) => img.decode())));
    await shot('sheets');
    for (const [id, action] of [['giraffe', 'Browse'], ['zebra', 'Graze']]) {
      await page.tap('a[href="#' + id + '"]');
      await page.waitForFunction((id) => document.querySelector('#names').value === id, id);
      assert.equal(await page.locator('#feed').textContent(), action);
      await page.tap('#portrait');
      assert(await page.locator('#hint').isHidden());
      await page.tap('#feed');
      await page.tap('#step');
      assert.equal(await page.getAttribute('#feed', 'aria-pressed'), 'true');
      await shot(id);
      await page.tap('#reset');
      assert.equal(await page.getAttribute('#portrait', 'aria-pressed'), 'false');
      await page.tap('a[href="#compare"]');
    }
    console.log('PASS', engine, 'giraffe and zebra links, close-up, feeding and reset');
    for (const id of ['kangaroo', 'emu', 'dingo', 'galah', 'cassowary', 'kookaburra', 'treefrog', 'ulysses']) {
      await page.evaluate((id) => { location.hash = id; }, id);
      await page.waitForFunction((id) => document.querySelector('#names').value === id, id);
      await page.tap('#step');
      assert.equal(await page.getAttribute('#wild', 'aria-pressed'), 'true');
    }
    console.log('PASS', engine, 'Australian field guide links and animation step');
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type.startsWith('webgl') ? null : get.call(this, type, ...args);
      };
    });
    await page.goto(url + '?fallback=1');
    await page.waitForFunction(() => document.querySelector('#viewer').hidden);
    assert(await page.locator('#safari video').isVisible());
    await shot('fallback');
    assert.deepEqual(errors, []);
    console.log('PASS', engine, 'comparison sheets, no unexpected downloads, video fallback without WebGL');
  } finally {
    await browser?.close();
    if (server.listening) {
      server.closeAllConnections();
      server.close();
    }
  }
}
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
