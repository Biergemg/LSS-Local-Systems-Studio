const fs = require('fs');
const root = process.argv[2];
const lock = JSON.parse(fs.readFileSync(root + '\\package-lock.json', 'utf8'));
const rows = [];
let optNonDev = 0, nonOpt = 0;
for (const [p, m] of Object.entries(lock.packages || {})) {
  if (!p || m.dev) continue;
  const name = p.split('node_modules/').pop();
  if (m.optional) optNonDev++; else nonOpt++;
  if (m.optional) rows.push({ name, version: m.version, license: m.license || null, os: m.os || null, cpu: m.cpu || null, libc: m.libc || null, peer: !!m.peer });
}
const groups = {};
for (const r of rows) {
  const g = r.name.startsWith('@img/') ? '@img' : r.name.startsWith('@next/swc') ? '@next/swc' : 'otros';
  (groups[g] = groups[g] || []).push(r);
}
const out = {
  lockfileVersion: lock.lockfileVersion,
  nonDevTotal: optNonDev + nonOpt, nonDevOptional: optNonDev, nonDevNonOptional: nonOpt,
  groupCounts: Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.length])),
  lgpl: rows.filter((r) => /LGPL/.test(r.license || '')).map((r) => r),
  swc: (groups['@next/swc'] || []),
  otros: (groups['otros'] || []),
  imgNonLgpl: (groups['@img'] || []).filter((r) => !/LGPL/.test(r.license || '')),
  nextOptionalPeerMeta: lock.packages['node_modules/next'] && { peerDepsMeta: lock.packages['node_modules/next'].peerDependenciesMeta, optionalDependencies: lock.packages['node_modules/next'].optionalDependencies },
};
const target = process.argv[3];
fs.writeFileSync(target, JSON.stringify(out, null, 2));
console.log('ok', JSON.stringify(out.groupCounts), 'lgpl', out.lgpl.length, 'total', out.nonDevTotal, 'optional', out.nonDevOptional);
