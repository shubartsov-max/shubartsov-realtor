import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const port = Number(process.env.PORT || 4174);
const allowed = new Set(['index.html', 'privacy.html', 'styles.css', 'app.js', 'config.js']);
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8' };
export const previewServer = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/__qa') {
      const width = Math.max(320, Math.min(1600, Number(url.searchParams.get('w')) || 390));
      const height = Math.max(568, Math.min(1200, Number(url.searchParams.get('h')) || 844));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(`<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Проверка адаптивности ${width}px</title><style>body{margin:0;padding:16px;background:#dce1dc;font:14px Arial,sans-serif}p{margin:0 0 12px;color:#245561}iframe{display:block;border:0;background:#f6f5f0;width:${width}px;height:${height}px;box-shadow:0 0 0 1px #bbc8bc}</style></head><body><p>Проверка адаптивности · ${width} × ${height}</p><iframe id="responsive-preview" title="Сайт в окне ${width}px" src="/index.html"></iframe></body></html>`);
      return;
    }
    let name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/^\/+/, '') || 'index.html';
    if (!allowed.has(name) && !/^assets\/[a-zA-Z0-9_.-]+$/.test(name)) { res.writeHead(404); res.end(); return; }
    const body = await readFile(path.join(root, name));
    res.writeHead(200, { 'Content-Type': mime[path.extname(name)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
}).listen(port, '127.0.0.1', () => console.log(`Local: http://127.0.0.1:${port}`));
