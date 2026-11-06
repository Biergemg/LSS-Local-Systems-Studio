import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { checkRun } from './check-release.mjs';
const dir=mkdtempSync(join(tmpdir(),'lss-v10-eval-'));
const sha=x=>createHash('sha256').update(x).digest('hex');
const at=new Date().toISOString();
try{
  const m={schema:'lss-web-v10/run/1',runId:'test-run-0001',mode:'hotfix',profile:'premium-commercial',builderId:'engineer-a',reviewerId:'reviewer-b',commit:'a'.repeat(40),gates:{}};
  writeFileSync(join(dir,'approved.txt'),'Human signed approval recorded for test fixture.');
  const approval={approved:true,approverId:'human-a',approvedAt:at,evidence:'approved.txt',sha256:sha(readFileSync(join(dir,'approved.txt')))};
  m.humanApproval={...approval};m.productionApproval={...approval};
  const checks=['lint','typecheck','build','affected-flow'].map(id=>{
    const artifact=id+'.log',content='Observed test execution fixture: '+id+' with exit code zero.';
    writeFileSync(join(dir,artifact),content);
    return {id,status:'PASS',executed:true,exitCode:0,command:'fixture '+id,startedAt:at,endedAt:at,artifact,sha256:sha(content)};
  });
  for(const stage of ['intake','impact-analysis','implementation','technical-qa','human-approval']){
    const file=stage==='technical-qa'?'qa.json':stage+'.md';
    const content=stage==='technical-qa'?JSON.stringify({commit:m.commit,checks}):'Documented and independently verifiable test fixture for '+stage;
    writeFileSync(join(dir,file),content);
    m.gates[stage]={status:'PASS',evidence:file,sha256:sha(content),verifiedAt:at};
  }
  const p=join(dir,'manifest.json');
  const save=()=>writeFileSync(p,JSON.stringify(m));
  save();assert.equal(checkRun(p,{skipGit:true}).ok,true,'valid fixture must pass');
  m.gates.intake.sha256='0'.repeat(64);save();assert.equal(checkRun(p,{skipGit:true}).ok,false,'tampered evidence blocks');
  m.gates.intake.sha256=sha(readFileSync(join(dir,'intake.md')));
  m.productionApproval.approved=false;save();assert.equal(checkRun(p,{skipGit:true}).ok,false,'approval blocks');
  m.productionApproval.approved=true;
  m.gates['technical-qa'].status='BLOCKED';save();assert.equal(checkRun(p,{skipGit:true}).ok,false,'missing QA blocks');
  m.gates['technical-qa'].status='PASS';
  rmSync(join(dir,'affected-flow.log'));save();assert.equal(checkRun(p,{skipGit:true}).ok,false,'nonexistent QA log blocks');
  console.log('V10 SELFTEST PASS: valid fixture + tamper, missing approval, missing QA and missing log');
}finally{rmSync(dir,{recursive:true,force:true});}
