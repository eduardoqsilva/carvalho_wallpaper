import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { exec } from 'node:child_process';

const root = path.resolve(process.cwd());
const args = process.argv.slice(2);
const portArgIdx = args.indexOf('--port');
const envPort = Number(process.env.PORT);
const argPort = portArgIdx >= 0 ? Number(args[portArgIdx + 1]) : NaN;
const startPort = Number.isFinite(argPort) && argPort > 0
  ? argPort
  : (Number.isFinite(envPort) && envPort > 0 ? envPort : 4173);
const shouldOpen = args.includes('--open');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
};

function openUrl(url) {
  const cmd = process.platform === 'win32'
    ? `start "" "${url}"`
    : process.platform === 'darwin'
      ? `open "${url}"`
      : `xdg-open "${url}"`;
  exec(cmd, () => { /* ignore launch errors */ });
}

function resolveSafePath(urlPath) {
  let cleanPath = '/';
  try {
    cleanPath = decodeURIComponent(urlPath.split('?')[0]);
  } catch {
    return null;
  }
  if (cleanPath === '/') cleanPath = '/preview.html';
  const rel = cleanPath.replace(/^\/+/, '');
  const full = path.resolve(root, rel);
  const rootPrefix = root.endsWith(path.sep) ? root : root + path.sep;
  if (full !== root && !full.startsWith(rootPrefix)) return null;
  return full;
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  let filePath = resolveSafePath(req.url || '/');
  if (!filePath) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, st) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    if (st.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    fs.readFile(filePath, (readErr, data) => {
      if (readErr) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      if (req.method === 'HEAD') res.end();
      else res.end(data);
    });
  });
});

function listenWithFallback(port, retriesLeft) {
  server.once('error', (err) => {
    if (err && err.code === 'EADDRINUSE' && retriesLeft > 0) {
      listenWithFallback(port + 1, retriesLeft - 1);
      return;
    }
    console.error(err);
    process.exit(1);
  });

  server.listen(port, '127.0.0.1', () => {
    const addr = server.address();
    const activePort = typeof addr === 'object' && addr ? addr.port : port;
    const previewUrl = `http://127.0.0.1:${activePort}/preview.html`;
    const rawUrl = `http://127.0.0.1:${activePort}/index.html`;
    console.log('');
    console.log('Servidor local de testes iniciado:');
    console.log(`  Preview com controles na lateral : ${previewUrl}`);
    console.log(`  Wallpaper puro (Wallpaper Engine): ${rawUrl}`);
    console.log('Pressione Ctrl+C para encerrar.');
    console.log('');
    if (shouldOpen) openUrl(previewUrl);
  });
}

listenWithFallback(startPort, 20);
