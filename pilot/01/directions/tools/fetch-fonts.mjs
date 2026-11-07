// Descarga las fuentes (SIL OFL 1.1) de los paquetes fontsource con versión exacta y las copia a ../fonts/.
// No usa Google Fonts en tiempo de ejecución: las páginas cargan estos archivos locales.
// Uso: node fetch-fonts.mjs <dir directions>
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
const root = process.argv[2];
const PKGS = [
  ['@fontsource-variable/archivo', '5.3.0', ['archivo-latin-standard-normal.woff2']],
  ['@fontsource-variable/inter-tight', '5.3.0', ['inter-tight-latin-wght-normal.woff2']],
  ['@fontsource-variable/newsreader', '5.3.0', ['newsreader-latin-standard-normal.woff2']],
  ['@fontsource-variable/space-grotesk', '5.3.0', ['space-grotesk-latin-wght-normal.woff2']],
  ['@fontsource/ibm-plex-mono', '5.3.0', ['ibm-plex-mono-latin-400-normal.woff2', 'ibm-plex-mono-latin-500-normal.woff2']],
];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lss-fonts-'));
fs.writeFileSync(path.join(tmp, 'package.json'), '{"name":"lss-fonts-tmp","version":"1.0.0","private":true}');
execSync('npm install --no-audit --no-fund --save-exact ' + PKGS.map(([p, v]) => p + '@' + v).join(' '), { cwd: tmp, stdio: 'inherit', shell: true });
const fonts = path.join(root, 'fonts');
const lic = path.join(fonts, 'licenses');
fs.mkdirSync(lic, { recursive: true });
const lines = [];
for (const [pkg, ver, files] of PKGS) {
  const base = path.join(tmp, 'node_modules', pkg);
  const real = JSON.parse(fs.readFileSync(path.join(base, 'package.json'), 'utf8')).version;
  if (real !== ver) throw new Error(pkg + ': versión ' + real + ' != ' + ver);
  for (const f of files) {
    const dst = path.join(fonts, f);
    fs.copyFileSync(path.join(base, 'files', f), dst);
    lines.push(crypto.createHash('sha256').update(fs.readFileSync(dst)).digest('hex') + '  ' + f + '  (' + pkg + '@' + ver + ')');
  }
  fs.copyFileSync(path.join(base, 'LICENSE'), path.join(lic, pkg.replace('@', '').replace('/', '__') + '.LICENSE.txt'));
}
fs.writeFileSync(path.join(fonts, 'SHA256SUMS.txt'), lines.join('\n') + '\n');
console.log(lines.join('\n'));
fs.rmSync(tmp, { recursive: true, force: true });
