import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const required = [
  'AGENTS.md', 'CLAUDE.md', 'v10/README.md', 'v10/contract.json',
  '.agents/skills/lss-web-v10/SKILL.md', '.claude/skills/lss-web-v10/SKILL.md',
  'v10/references/research.md', 'v10/references/creative-direction.md',
  'v10/references/motion-assets.md', 'v10/references/engineering.md',
  'v10/references/commercial.md', 'v10/references/quality-review.md',
  'v10/playbooks/premium-commercial.md', 'v10/playbooks/signature-studio.md',
  'v10/playbooks/cinematic-flagship.md', 'v10/templates/run-manifest.example.json',
  'v10/scripts/check-release.mjs', 'v10/scripts/selftest.mjs', 'v10/scripts/run-tech-qa.mjs', 'v10/scripts/bootstrap-project.mjs',
  'v10/templates/AGENTS.client.md', 'v10/templates/CLAUDE.client.md',
];
const failures = [];
for (const rel of required) {
  const full = join(root, rel);
  if (!existsSync(full) || !statSync(full).isFile() || statSync(full).size === 0) failures.push('MISSING: ' + rel);
}
if (!failures.length) {
  const c = JSON.parse(readFileSync(join(root, 'v10/contract.json'), 'utf8'));
  if (c.schema !== 'lss-web-v10/1' || c.status !== 'protocol-installed-not-certified') failures.push('CONTRACT_SCHEMA');
  for (const m of ['research','new-build','revision','hotfix']) {
    if (!Array.isArray(c.modes[m])) failures.push('MODE: ' + m);
    else for (const gate of c.modes[m]) if (!c.gates[gate]) failures.push('UNDEFINED_GATE: ' + gate);
  }
  const names = ['.agents/skills/lss-web-v10/SKILL.md','.claude/skills/lss-web-v10/SKILL.md'];
  const [a,b] = names.map(n=>readFileSync(join(root,n),'utf8').replace(/\r\n/g,'\n'));
  if (a !== b) failures.push('SKILL_MIRRORS_DIVERGED');
  if (!a.startsWith('---\nname: lss-web-v10\n') || !a.includes('description:')) failures.push('INVALID_SKILL_FRONTMATTER');
  if (!readFileSync(join(root,'AGENTS.md'),'utf8').includes('LSS WEB V10')) failures.push('AGENT_CONTRACT_MISSING');
  const obsolete = 'v' + (5+3);
  for (const p of ['docs/'+obsolete, '.'+obsolete, 'V'+(5+3)+'_DELIVERY_EVIDENCE.json']) {
    if (existsSync(join(root, p))) failures.push('OBSOLETE_ACTIVE_PATH: ' + p);
  }
  const forbidden = new RegExp('\\b'+obsolete+'\\b', 'i');
  for (const rel of ['AGENTS.md','CLAUDE.md','v10/README.md',...names]) {
    if (forbidden.test(readFileSync(join(root,rel),'utf8'))) failures.push('OBSOLETE_ACTIVE_TEXT: ' + rel);
  }
}
if (failures.length) { console.error('V10 CONTRACT BLOCKED\n' + failures.join('\n')); process.exit(1); }
console.log('V10 CONTRACT PASS: required files, modes, synchronized skills, no obsolete operational paths');
