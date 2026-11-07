const fs = require('fs');
const j = JSON.parse(fs.readFileSync(process.argv[2], 'utf8').replace(/^﻿/, ''));
const r = j.runs.filter((x) => x.formFactor === 'mobile' && x.url === '/')[1];
const a = r.lhr.audits;
for (const id of ['legacy-javascript-insight', 'unused-javascript', 'render-blocking-insight', 'network-dependency-tree-insight', 'font-display-insight', 'forced-reflow-insight']) {
  const x = a[id];
  if (!x) { console.log(id, 'ausente'); continue; }
  console.log('\n##', id, 'score', x.score, x.displayValue || '');
  console.log(JSON.stringify(x.details, null, 0).slice(0, 1800));
}
console.log('\nkeys con insight:', Object.keys(a).filter((k) => /insight/.test(k) && a[k].score !== null && a[k].score < 0.9).join(', '));
