import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname, relative, isAbsolute, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const contract = JSON.parse(readFileSync(resolve(root, 'v10/contract.json'), 'utf8'));
const hash = b => createHash('sha256').update(b).digest('hex');
function safeArtifact(base,name) {
  if(typeof name!=='string'||!name.trim()||isAbsolute(name)) return null;
  const full=resolve(base,name), rel=relative(base,full);
  return rel&&rel!=='..'&&!rel.startsWith('..'+sep) ? full : null;
}
function validateEvidence(base,e,label,errors) {
  if(e?.status!=='PASS'){errors.push(label+': NOT_PASS');return null;}
  const file=safeArtifact(base,e.evidence);
  if(!file||!existsSync(file)){errors.push(label+': EVIDENCE_MISSING');return null;}
  const bytes=readFileSync(file);
  if(bytes.length<16){errors.push(label+': EVIDENCE_EMPTY');return null;}
  if(!/^[a-f0-9]{64}$/i.test(e.sha256||'')||hash(bytes)!==e.sha256){errors.push(label+': EVIDENCE_HASH_MISMATCH');return null;}
  if(!e.verifiedAt||Number.isNaN(Date.parse(e.verifiedAt)))errors.push(label+': TIMESTAMP_MISSING');
  return file;
}
function verifyQa(base,path,commit,mode,errors){
  let qa;
  try{qa=JSON.parse(readFileSync(path,'utf8'));}catch{errors.push('QA_JSON_INVALID');return;}
  if(qa.commit!==commit)errors.push('QA_COMMIT_MISMATCH');
  const required=mode==='hotfix'?['lint','typecheck','build','affected-flow']:['lint','typecheck','build','browser','accessibility','keyboard','reduced-motion','responsive','performance'];
  for(const id of required){
    const check=(qa.checks||[]).find(x=>x?.id===id);
    if(!check||check.status!=='PASS'||check.executed!==true||check.exitCode!==0){
      errors.push('QA_NOT_EXECUTED: '+id);continue;
    }
    if(typeof check.command!=='string'||!check.command.trim()||!check.startedAt||!check.endedAt||Number.isNaN(Date.parse(check.startedAt))||Number.isNaN(Date.parse(check.endedAt))){
      errors.push('QA_PROVENANCE_MISSING: '+id);continue;
    }
    const evidence=validateEvidence(base,{status:'PASS',evidence:check.artifact,sha256:check.sha256,verifiedAt:check.endedAt},'QA_'+id,errors);
    if(!evidence)continue;
  }
  // JSON cannot serialize NaN/Infinity; reject ambiguous nulls in numeric metrics instead.
  const walk=(value,key='')=>{
    if(Array.isArray(value))value.forEach(v=>walk(v,key));
    else if(value&&typeof value==='object')Object.entries(value).forEach(([k,v])=>walk(v,k));
    else if((key==='lcp'||key==='inp'||key==='cls'||key==='fps'||key==='score')&&(value===null||typeof value!=='number'||!Number.isFinite(value)))errors.push('INVALID_METRIC: '+key);
  };
  walk(qa.metrics||{});
}
export function checkRun(manifestPath,options={}){
  const errors=[],base=dirname(resolve(manifestPath));let m;
  try{m=JSON.parse(readFileSync(manifestPath,'utf8'));}catch(e){return {ok:false,errors:['MANIFEST_UNREADABLE: '+e.message]};}
  if(m.schema!=='lss-web-v10/run/1')errors.push('RUN_SCHEMA');
  if(!/^[a-z0-9][a-z0-9-]{5,63}$/.test(m.runId||''))errors.push('RUN_ID');
  if(!contract.modes[m.mode]||m.mode==='research')errors.push('RELEASE_MODE_INVALID');
  if(!contract.profiles.includes(m.profile))errors.push('PROFILE');
  if(!m.builderId||m.builderId.startsWith('REPLACE'))errors.push('BUILDER_MISSING');
  if(!/^[a-f0-9]{7,40}$/i.test(m.commit||''))errors.push('COMMIT_MISSING');
  for(const gate of contract.modes[m.mode]||[]){
    const path=validateEvidence(base,m.gates?.[gate],'GATE_'+gate,errors);
    if(path&&gate==='technical-qa')verifyQa(base,path,m.commit,m.mode,errors);
  }
  if((contract.modes[m.mode]||[]).includes('independent-review')&&
     (!m.reviewerId||m.reviewerId===m.builderId||m.reviewerId.startsWith('REPLACE')))errors.push('REVIEW_NOT_INDEPENDENT');
  for(const label of ['humanApproval','productionApproval']){
    const a=m[label];
    if(a?.approved!==true||!a.approverId||!a.approvedAt||Number.isNaN(Date.parse(a.approvedAt)))errors.push(label.toUpperCase()+'_MISSING');
    const file=safeArtifact(base,a?.evidence);
    if(!file||!existsSync(file)||readFileSync(file).length<16)errors.push(label.toUpperCase()+'_EVIDENCE_MISSING');
    else if(!/^[a-f0-9]{64}$/i.test(a.sha256||'')||hash(readFileSync(file))!==a.sha256)errors.push(label.toUpperCase()+'_HASH_MISMATCH');
  }
  if(!options.skipGit){
    try{
      const commit=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
      if(commit!==m.commit)errors.push('GIT_COMMIT_MISMATCH');
      const status=execFileSync('git',['status','--porcelain','--untracked-files=no'],{cwd:root,encoding:'utf8'});
      if(status.trim())errors.push('WORKTREE_DIRTY');
    }catch{errors.push('GIT_UNAVAILABLE');}
  }
  return {ok:errors.length===0,errors,runId:m.runId,mode:m.mode};
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(fileURLToPath(import.meta.url))){
  if(!process.argv[2]){console.error('Usage: node v10/scripts/check-release.mjs <run-manifest.json>');process.exit(2);}
  const res=checkRun(resolve(process.argv[2]));
  if(!res.ok){console.error('V10 RELEASE BLOCKED: '+res.errors.join(' | '));process.exit(1);}
  console.log('V10 RELEASE ELIGIBLE for separately authorized deployment: '+res.runId);
}
