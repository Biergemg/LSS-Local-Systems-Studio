// Genera las vistas previas de la ronda 2: fuentes en base64 y sin envoltorio <html>/<head>/<body> (la plataforma lo añade).
// Uso: node build-preview.mjs <dir pilot/02> <dir salida>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const [root, outDir] = process.argv.slice(2);
const MAP = { 'lss-visor': 'a-visor', 'lss-vecindario': 'c-vecindario' };
fs.mkdirSync(outDir, { recursive: true });
for (const [k, d] of Object.entries(MAP)) {
  let s = fs.readFileSync(path.join(root, d, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
  s = s.replace(/url\(\.\.\/fonts\/([a-z0-9-]+\.woff2)\)/g, (_, f) => 'url(data:font/woff2;base64,' + fs.readFileSync(path.join(root, 'fonts', f)).toString('base64') + ')');
  for (const re of [/<!doctype html>\s*/i, /<html[^>]*>\s*/i, /<head>\s*/i, /<meta charset[^>]*>\s*/i, /<meta name="viewport"[^>]*>\s*/i, /<\/head>\s*/i, /<body>\s*/i, /<\/body>\s*/i, /<\/html>\s*/i]) s = s.replace(re, '');
  s = s.replace('</title>', '</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n<script>document.documentElement.lang="es-MX"</script>');
  fs.writeFileSync(path.join(outDir, k + '.html'), s);
  console.log(k + '.html', s.length, crypto.createHash('sha256').update(s).digest('hex'));
}
