import { mkdirSync,writeFileSync,existsSync,readFileSync } from 'node:fs';
import { join,resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
const root=resolve(fileURLToPath(new URL('../..',import.meta.url)));
const contract=JSON.parse(readFileSync(join(root,'v10/contract.json'),'utf8'));
const mode=process.argv[2]||'new-build',profile=process.argv[3]||'premium-commercial';
if(!contract.modes[mode]||!contract.profiles.includes(profile)){console.error('Invalid mode or profile');process.exit(2);}
const id='run-'+new Date().toISOString().slice(0,10)+'-'+randomUUID().slice(0,8);
const path=join(root,'v10/runs',id),gates={};
mkdirSync(path,{recursive:true});
for(const g of contract.modes[mode])gates[g]={status:'BLOCKED',evidence:null,sha256:null,verifiedAt:null};
const m={schema:'lss-web-v10/run/1',runId:id,mode,profile,builderId:null,reviewerId:null,commit:null,gates,checks:[],humanApproval:{approved:false,approverId:null,approvedAt:null,evidence:null},productionApproval:{approved:false,approverId:null,approvedAt:null,evidence:null}};
const file=join(path,'manifest.json');
if(existsSync(file))throw new Error('Refusing overwrite');
writeFileSync(file,JSON.stringify(m,null,2)+'\n');
console.log('V10 RUN INITIALIZED (all gates BLOCKED): '+file);
