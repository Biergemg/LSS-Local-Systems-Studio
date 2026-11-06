import { existsSync, mkdirSync, readdirSync, copyFileSync } from 'node:fs';
import { resolve, join, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const source=resolve(fileURLToPath(new URL('../..',import.meta.url)));
const arg=process.argv[2],apply=process.argv.includes('--apply');
if(!arg){console.error('Usage: node v10/scripts/bootstrap-project.mjs <target-project> [--apply]');process.exit(2);}
const target=resolve(arg),rel=relative(source,target);
if(!rel||(!rel.startsWith('..'+sep)&&rel!== '..')){console.error('TARGET_MUST_BE_SEPARATE_PROJECT');process.exit(2);}
const manifest=[
 ['v10/contract.json','v10/contract.json'],['v10/README.md','v10/README.md'],
 ['v10/templates/AGENTS.client.md','AGENTS.md'],['v10/templates/CLAUDE.client.md','CLAUDE.md'],
 ['.agents/skills/lss-web-v10/SKILL.md','.agents/skills/lss-web-v10/SKILL.md'],
 ['.agents/skills/lss-web-v10/SKILL.md','.claude/skills/lss-web-v10/SKILL.md']
];
for(const base of ['references','playbooks','scripts','templates']){
  const folder=join(source,'v10',base);
  for(const entry of readdirSync(folder,{withFileTypes:true})){
    if(!entry.isFile())throw new Error('Unexpected nested directory in '+base);
    manifest.push(['v10/'+base+'/'+entry.name,'v10/'+base+'/'+entry.name]);
  }
}
const conflicts=manifest.filter(([,dest])=>existsSync(join(target,dest))).map(([,dest])=>dest);
if(conflicts.length){console.error('BOOTSTRAP BLOCKED: existing files: '+conflicts.join(', '));process.exit(1);}
if(!apply){console.log('DRY RUN: would install '+manifest.length+' files into '+target+'; add --apply for explicit installation');process.exit(0);}
mkdirSync(target,{recursive:true});
for(const [src,dst] of manifest){
  const to=join(target,dst);
  mkdirSync(dirname(to),{recursive:true});
  copyFileSync(join(source,src),to);
}
console.log('V10 BOOTSTRAP INSTALLED: '+manifest.length+' files; no package installs, no git changes, no deployment: '+target);
