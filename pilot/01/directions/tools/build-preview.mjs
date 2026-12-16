// Genera las páginas de vista previa (una por dirección) a partir de las fuentes vigentes:
// fuentes en base64 y sin envoltorio <html>/<head>/<body> (la plataforma de publicación lo añade).
// Uso: node build-preview.mjs <dir directions> <dir salida> [full]
// Con «full» conserva el documento completo (doctype/head/body) y escribe <k>.full.html: son los marcos de la vista comparativa.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const [root, outDir, mode] = process.argv.slice(2);
const FULL = mode === 'full';
const MAP = { a: 'a-plano-secuencia', b: 'b-tres-tomas', c: 'c-luz-encendida' };
fs.mkdirSync(outDir, { recursive: true });
for (const [k, d] of Object.entries(MAP)) {
  let s = fs.readFileSync(path.join(root, d, 'index.html'), 'utf8');
  s = s.replace(/url\(\.\.\/fonts\/([a-z0-9-]+\.woff2)\)/g, (_, f) => 'url(data:font/woff2;base64,' + fs.readFileSync(path.join(root, 'fonts', f)).toString('base64') + ')');
  if (!FULL) for (const re of [/<!doctype html>\s*/i, /<html[^>]*>\s*/i, /<head>\s*/i, /<meta charset[^>]*>\s*/i, /<meta name="viewport"[^>]*>\s*/i, /<\/head>\s*/i, /<body>\s*/i, /<\/body>\s*/i, /<\/html>\s*/i]) s = s.replace(re, '');
  if (!FULL) s = s.replace('</title>', '</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n<script>document.documentElement.lang="es-MX"</script>');
  fs.writeFileSync(path.join(outDir, k + (FULL ? '.full' : '') + '.html'), s);
  console.log(k + (FULL ? '.full' : '') + '.html', s.length, crypto.createHash('sha256').update(s).digest('hex'));
}
