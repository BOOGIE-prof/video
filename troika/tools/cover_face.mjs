// Cover with the author's face: renders troika/cover_face.html -> PNG.  node tools/cover_face.mjs deliverables/troika_cover.png
import { createRequire } from 'module'; const require = createRequire('/usr/lib/node_modules/');
const { chromium } = require('playwright');
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve('troika');
const types = { '.html': 'text/html', '.woff2': 'font/woff2', '.otf': 'font/otf', '.png': 'image/png', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => { const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname)); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('console', (m) => m.type() === 'error' && console.error(m.text()));
await page.goto(`http://127.0.0.1:${server.address().port}/cover_face.html`);
await page.waitForFunction(() => window.done === true, null, { timeout: 30000 });
await (await page.$('#c')).screenshot({ path: process.argv[2] || 'deliverables/troika_cover.png' });
await b.close(); server.close();
