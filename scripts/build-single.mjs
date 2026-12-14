import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';

const root = process.cwd();
const htmlPath = path.join(root, 'index.html');
const outDir = path.join(root, 'dist');
const outHtmlPath = path.join(outDir, 'index.html');

const result = await esbuild.build({
  entryPoints: [path.join(root, 'src', 'main.ts')],
  bundle: true,
  minify: true,
  write: false,
  logLevel: 'warning',
});

const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = fs.readFileSync(htmlPath, 'utf8');
const target = '<script src="bundle.js"></script>';

if (!html.includes(target)) {
  throw new Error(`Expected "${target}" in index.html`);
}

const singleHtml = html.replace(target, () => `<script>${js}</script>`);
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outHtmlPath, singleHtml, 'utf8');

const kb = (Buffer.byteLength(singleHtml, 'utf8') / 1024).toFixed(1);
console.log(`Generated ${path.relative(root, outHtmlPath)} (${kb} KB)`);
