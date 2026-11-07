const fs = require('fs');
const f = process.argv[2];
const j = JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
const runs = j.runs || [];
const groups = {};
for (const r of runs) (groups[r.url + '@' + r.formFactor] = groups[r.url + '@' + r.formFactor] || []).push(r);
const num = (r, id) => r.lhr.audits[id] && r.lhr.audits[id].numericValue;
for (const [k, arr] of Object.entries(groups)) {
  if (!k.endsWith('mobile')) continue;
  console.log('\n=== ' + k + ' (' + arr.length + ' corridas)');
  console.log('LCP/TBT por corrida:', arr.map((r, i) => i + ':' + Math.round(num(r, 'largest-contentful-paint')) + '/' + Math.round(num(r, 'total-blocking-time'))).join('  '));
  const sorted = [...arr].sort((a, b) => num(a, 'largest-contentful-paint') - num(b, 'largest-contentful-paint'));
  const r = sorted[Math.floor(sorted.length / 2)];
  const a = r.lhr.audits;
  console.log('corrida mediana por LCP: índice', arr.indexOf(r), 'LCP', Math.round(num(r, 'largest-contentful-paint')), 'TBT', Math.round(num(r, 'total-blocking-time')), 'FCP', Math.round(num(r, 'first-contentful-paint')), 'TTI', Math.round(num(r, 'interactive') || 0), 'SI', Math.round(num(r, 'speed-index') || 0));
  console.log('benchmarkIndex', r.lhr.environment && r.lhr.environment.benchmarkIndex, 'hostUA', r.lhr.environment && r.lhr.environment.hostUserAgent);
  console.log('settings', JSON.stringify({ m: r.lhr.configSettings.throttlingMethod, t: r.lhr.configSettings.throttling }));
  const lcpIns = a['lcp-breakdown-insight'];
  if (lcpIns && lcpIns.details) console.log('lcp-breakdown-insight', JSON.stringify(lcpIns.details).slice(0, 900));
  const lcpEl = a['largest-contentful-paint-element'];
  if (lcpEl && lcpEl.details) console.log('lcp-element', JSON.stringify(lcpEl.details.items).slice(0, 1200));
  const mw = a['mainthread-work-breakdown'];
  if (mw && mw.details) console.log('mainthread-work', Math.round(mw.numericValue), JSON.stringify(mw.details.items.map((x) => [x.group, Math.round(x.duration)])));
  const boot = a['bootup-time'];
  if (boot && boot.details) console.log('bootup-time', Math.round(boot.numericValue), JSON.stringify(boot.details.items.slice(0, 8).map((x) => [x.url.slice(-45), Math.round(x.total), 'script', Math.round(x.scripting), 'parse', Math.round(x.scriptParseCompile)])));
  const lt = a['long-tasks'];
  if (lt && lt.details) console.log('long-tasks', JSON.stringify(lt.details.items.slice(0, 10).map((x) => [x.url.slice(-45), Math.round(x.startTime), Math.round(x.duration)])));
  const tbt = a['total-blocking-time'];
  console.log('tbt score', tbt && tbt.score);
  const nr = a['network-requests'];
  if (nr && nr.details) {
    const items = nr.details.items;
    const by = {};
    for (const x of items) { const t = x.resourceType || 'other'; by[t] = by[t] || { n: 0, kb: 0 }; by[t].n++; by[t].kb += (x.transferSize || 0) / 1024; }
    console.log('requests por tipo', JSON.stringify(Object.fromEntries(Object.entries(by).map(([t, v]) => [t, v.n + ' req / ' + v.kb.toFixed(1) + ' KB']))));
    console.log('scripts', JSON.stringify(items.filter((x) => x.resourceType === 'Script').map((x) => [x.url.split('/').pop().slice(0, 30), (x.transferSize / 1024).toFixed(1) + 'KB', Math.round(x.networkRequestTime), Math.round(x.networkEndTime)])));
    console.log('fonts', JSON.stringify(items.filter((x) => x.resourceType === 'Font').map((x) => [x.url.split('/').pop().slice(0, 30), (x.transferSize / 1024).toFixed(1) + 'KB', Math.round(x.networkRequestTime), Math.round(x.networkEndTime)])));
    console.log('doc', JSON.stringify(items.filter((x) => x.resourceType === 'Document').map((x) => [x.url.slice(-40), (x.transferSize / 1024).toFixed(1) + 'KB', Math.round(x.networkRequestTime), Math.round(x.networkEndTime)])));
  }
  for (const id of ['render-blocking-insight', 'unused-javascript', 'legacy-javascript-insight', 'dom-size-insight', 'font-display-insight', 'network-dependency-tree-insight', 'third-parties-insight', 'cache-insight']) {
    const x = a[id];
    if (x) console.log(id, 'score', x.score, 'savingsMs', x.metricSavings ? JSON.stringify(x.metricSavings) : '', x.displayValue || '');
  }
}
