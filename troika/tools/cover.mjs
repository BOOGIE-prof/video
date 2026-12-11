// Cover for plexus2: renders troika/index.html?cover=1 to a 1080x1920 PNG.
//   node tools/cover_plexus2.mjs deliverables/troika_cover.png   (run from the plexus/ folder)
import { createRequire } from 'module'; const require = createRequire('/usr/lib/node_modules/');
const { chromium } = require('playwright');
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve('.');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.otf': 'font/otf', '.png': 'image/png', '.wav': 'audio/wav' };
const server = http.createServer((req, res) => { const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname)); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const port = server.address().port;
const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('console', (m) => m.type() === 'error' && console.error(m.text()));
await page.goto(`http://127.0.0.1:${port}/troika/index.html?render=1&blur=0&fps=60&format=9x16&w=1080&h=1920&cover=1`);
await page.waitForFunction(() => window.filmReady === true, null, { timeout: 60000 });
await page.evaluate(() => window.seek(30));
await (await page.$('#film')).screenshot({ path: process.argv[2] || 'deliverables/troika_cover.png' });
await b.close(); server.close();
