const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const root = process.argv[2];
const out = {};
// 1) componentes cliente propios
const clientFiles = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '.next' || e.name === 'v10' || e.name.startsWith('.')) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(tsx|ts|jsx|js)$/.test(e.name)) {
      const head = fs.readFileSync(p, 'utf8').slice(0, 200);
      if (/^\s*(['"])use client\1/m.test(head)) clientFiles.push(path.relative(root, p).replace(/\\/g, '/') + ' (' + fs.statSync(p).size + ' B)');
    }
  }
})(root);
out.clientComponents = clientFiles;
// 2) chunks
const dir = path.join(root, '.next', 'static', 'chunks');
const markers = ['react-dom', 'ReactDOM', 'hydrateRoot', 'lss-tracking-consent', 'TrackingConsent', 'gtag', 'fbq', 'IntersectionObserver', 'useRouter', 'next-router', 'AppRouter', '__next_f', 'HeroTitle', 'scheduler', 'prefetch', 'segment-cache'];
out.chunks = [];
for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith('.js')) continue;
  const b = fs.readFileSync(path.join(dir, f));
  const s = b.toString('utf8');
  const found = markers.filter((m) => s.includes(m));
  out.chunks.push({ f, raw: b.length, gz: zlib.gzipSync(b).length, markers: found });
}
out.chunks.sort((a, b) => b.gz - a.gz);
fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 2));
console.log('clientComponents', clientFiles.length);
for (const c of out.chunks.slice(0, 14)) console.log(c.f, 'raw', c.raw, 'gz', c.gz, c.markers.join(','));
console.log(clientFiles.join('\n'));
