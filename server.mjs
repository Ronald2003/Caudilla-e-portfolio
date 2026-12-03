import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const publicFiles = new Set(['index.html', 'styles.css', 'theme.css', 'app.js', 'content.js']);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.ttf': 'font/ttf', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.jpeg': 'image/jpeg', '.pdf': 'application/pdf', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.txt': 'text/plain; charset=utf-8' };

export function publicPath(requestUrl) {
  let name;
  try { name = decodeURIComponent(new URL(requestUrl, 'http://localhost').pathname).replaceAll('\\', '/').replace(/^\//, '') || 'index.html'; }
  catch { return null; }
  if (name.split('/').some(segment => segment.startsWith('.'))) return null;
  if (!publicFiles.has(name) && !name.startsWith('assets/')) return null;
  const absolute = path.resolve(root, name);
  if (path.relative(root, absolute).startsWith('..') || name.includes('\0')) return null;
  return absolute;
}

export function createPortfolioServer() {
  return http.createServer(async (request, response) => {
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end('Method not allowed');
      return;
    }
    const file = publicPath(request.url);
    try {
      if (!file) throw new Error('Not public');
      const info = await stat(file);
      if (!info.isFile()) throw new Error('Not a file');
      response.writeHead(200, {
        'Content-Type': types[path.extname(file)] || 'text/plain; charset=utf-8',
        'Content-Length': info.size,
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; media-src 'self'; object-src 'self'; frame-src 'self' https://docs.google.com https://drive.google.com https://measurelab.ai.studio https://*.google.com https://*.googleusercontent.com; base-uri 'self'; frame-ancestors 'self'",
      });
      if (request.method === 'HEAD') response.end();
      else createReadStream(file).on('error', () => response.destroy()).pipe(response);
    } catch {
      response.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 5173);
  const server = createPortfolioServer();
  server.on('error', error => { console.error(`Could not start preview: ${error.message}`); process.exitCode = 1; });
  server.listen(port, '0.0.0.0', () => console.log(`Student Portfolio: http://127.0.0.1:${port} (also accessible on the local network)`));
}
