import { mkdirSync,writeFileSync } from 'node:fs';
import { resolve,join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync,execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const root=resolve(fileURLToPath(new URL('../..',import.meta.url)));
const runId=process.argv[2];
if(!/^run-[a-z0-9-]+$/.test(runId||'')){console.error('Usage: node v10/scripts/run-tech-qa.mjs <run-id>');process.exit(2);}
const out=join(root,'v10/runs',runId),sha=b=>createHash('sha256').update(b).digest('hex');
mkdirSync(out,{recursive:true});
const cmd=[['lint','npm',['run','lint']],['typecheck','npx',['--no-install','tsc','--noEmit','--incremental','false']],['build','npm',['run','build']]];
const commit=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const checks=[];
for(const [id,exe,args] of cmd){
  const startedAt=new Date().toISOString();
  const proc=spawnSync(exe,args,{cwd:root,encoding:'utf8',shell:process.platform==='win32',timeout:180000});
  const endedAt=new Date().toISOString();
  const stdout=(proc.stdout||'')+'\n'+(proc.stderr||'');
  const artifact='qa-'+id+'.log',bytes='command='+exe+' '+args.join(' ')+'\n'+stdout+'\nexitCode='+String(proc.status);
  writeFileSync(join(out,artifact),bytes);
  checks.push({id,command:exe+' '+args.join(' '),executed:true,exitCode:proc.status,status:proc.status===0?'PASS':'FAIL',startedAt,endedAt,artifact,sha256:sha(bytes)});
}
for(const id of ['browser','accessibility','keyboard','reduced-motion','responsive','performance','affected-flow'])
  checks.push({id,status:'BLOCKED',executed:false,reason:'No executable verified test configured; requires measured evidence'});
const file=join(out,'qa.json');
writeFileSync(file,JSON.stringify({schema:'lss-web-v10/qa/1',commit,checks,metrics:{}},null,2)+'\n');
console.log('V10 technical QA evidence written: '+file+' | PASS '+checks.filter(x=>x.status==='PASS').length+'/3 deterministic commands; browser/manual BLOCKED');
if(checks.some(x=>x.status==='FAIL'))process.exit(1);
