"use strict";

const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright-core");
const root = path.resolve(__dirname, "..");
const prefix = "/Kid-games/";

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (!url.pathname.startsWith(prefix)) return res.writeHead(404).end();
    let relative = url.pathname.slice(prefix.length);
    if (!relative || relative.endsWith("/")) relative += "index.html";
    const file = path.resolve(root, relative);
    if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
    const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript" };
    try {
      const bytes = await fs.readFile(file);
      res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" }).end(bytes);
    } catch { res.writeHead(404).end(); }
  });
  try {
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const base = `http://127.0.0.1:${server.address().port}${prefix}`;
    for (const mobile of [false, true]) {
      const context = await browser.newContext({
        viewport: mobile ? { width: 320, height: 650 } : { width: 1100, height: 780 },
        isMobile: mobile, hasTouch: mobile, reducedMotion: mobile ? "reduce" : "no-preference", serviceWorkers: "block",
      });
      try {
        await context.addInitScript(() => {
          window.spinSamples = 0;
          Object.defineProperty(Crypto.prototype, "getRandomValues", { value(array) {
            window.spinSamples++;
            array[0] = 3;
            return array;
          } });
        });
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", error => errors.push(error.message));
        await page.goto(base);
        await page.getByRole("searchbox").fill("number wheel");
        await page.getByRole("link", { name: /number wheel/i }).click();
        assert.equal(page.url(), base + "games/number-wheel/");
        assert.equal(await page.locator("#sectors path").count(), 4);
        const spin = page.getByRole("button", { name: "Spin!" });
        const range = page.getByLabel("Numbers");
        assert.ok((await spin.boundingBox()).height >= 44);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (mobile) await spin.tap();
        else {
          await spin.focus();
          await spin.press("Space");
          assert.equal(await spin.getAttribute("aria-disabled"), "true");
          assert.equal(await range.isDisabled(), true);
          await spin.press("Enter"); // Must not start a second spin mid-animation.
        }
        await page.getByRole("status").getByText("You spun 4!").waitFor();
        assert.equal(await page.evaluate(() => window.spinSamples), 1);
        assert.equal(await spin.getAttribute("aria-disabled"), null);
        // Actual SVG geometry: the fourth wedge's centerline points up after rotating.
        assert.ok(await page.locator("#sectors text").last().evaluate(node => {
          const screen = new DOMPoint(+node.getAttribute("x"), +node.getAttribute("y")).matrixTransform(node.getScreenCTM());
          const svg = node.ownerSVGElement.getBoundingClientRect();
          return Math.abs(screen.x - (svg.left + svg.width / 2)) < 1 && screen.y < svg.top + svg.height / 2;
        }));
        await range.selectOption("7");
        assert.equal(await page.locator("#sectors path").count(), 7);
        assert.match(await page.locator("#wheel-odds").textContent(), /1 in 7/);
        await page.reload();
        assert.equal(await range.inputValue(), "7");
        assert.equal(await page.locator("#sectors path").count(), 7);
        await page.getByRole("link", { name: /Back to the Arcade/ }).click();
        assert.equal(page.url(), base);
        assert.deepEqual(errors, []);
      } finally { await context.close(); }
    }
  } finally {
    server.close();
    await browser.close();
  }
}

main().then(() => console.log("Number Wheel: arcade entry, keyboard spin, touch, pointer, and persistence pass."))
  .catch(error => { console.error(error); process.exitCode = 1; });
