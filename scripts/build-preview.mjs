import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';

const root = process.cwd();
const previewHtmlPath = path.join(root, 'preview.html');
const projectJsonPath = path.join(root, 'project.json');
const outDir = path.join(root, 'dist');
const outHtmlPath = path.join(outDir, 'preview.html');

const result = await esbuild.build({
  entryPoints: [path.join(root, 'src', 'main.ts')],
  bundle: true,
  minify: true,
  write: false,
  logLevel: 'warning',
});

const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const projectJson = fs.readFileSync(projectJsonPath, 'utf8').trim().replace(/<\/script/gi, '<\\/script');
const html = fs.readFileSync(previewHtmlPath, 'utf8');

const fallbackRe = /(<script type="application\/json" id="we-project-fallback">)[\s\S]*?(<\/script>)/;
if (!fallbackRe.test(html)) {
  throw new Error('Expected #we-project-fallback script block in preview.html');
}

const hookTarget = '<!-- INLINE_BUNDLE_HOOK -->';
if (!html.includes(hookTarget)) {
  throw new Error(`Expected "${hookTarget}" in preview.html`);
}

const inlineScript = `<script>
window.__PREVIEW_INLINE_MODE__ = true;
window.__RUN_INLINE_BUNDLE__ = function() {
${js}
};
</script>`;

const standaloneHtml = html
  .replace(fallbackRe, (_m, open, close) => `${open}\n${projectJson}\n${close}`)
  .replace(hookTarget, () => inlineScript);

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outHtmlPath, standaloneHtml, 'utf8');

const kb = (Buffer.byteLength(standaloneHtml, 'utf8') / 1024).toFixed(1);
console.log(`Generated ${path.relative(root, outHtmlPath)} (${kb} KB)`);
